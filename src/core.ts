import { DELTA, DIRS, OPPOSITE, pointKey, type Direction, type Environment, type LevelSpec, type Maze, type MazeCell, type Point, type SmellType, type Walls } from "./types";

export class SeededRandom {
  private state: number;
  constructor(seed: number) { this.state = seed >>> 0 || 0x6d2b79f5; }
  next() {
    let t = this.state += 0x6d2b79f5;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  int(max: number) { return Math.floor(this.next() * max); }
  shuffle<T>(items: T[]) {
    for (let i = items.length - 1; i > 0; i--) {
      const j = this.int(i + 1); [items[i], items[j]] = [items[j], items[i]];
    }
    return items;
  }
}

const blankEnvironment = (): Environment => ({ temperature: 0, humidity: 0, smells: [], wind: { from: null, strength: 0 } });
const walls = (): Walls => ({ N: true, E: true, S: true, W: true });
export const cellAt = (maze: Pick<Maze, "width" | "cells">, point: Point) => maze.cells[point.y * maze.width + point.x];
export const inBounds = (width: number, height: number, p: Point) => p.x >= 0 && p.y >= 0 && p.x < width && p.y < height;

function neighbors(width: number, height: number, p: Point) {
  return DIRS.map((direction) => ({ direction, point: { x: p.x + DELTA[direction].x, y: p.y + DELTA[direction].y } }))
    .filter(({ point }) => inBounds(width, height, point));
}

function carve(cells: MazeCell[], width: number, a: Point, b: Point, direction: Direction) {
  cells[a.y * width + a.x].walls[direction] = false;
  cells[b.y * width + b.x].walls[OPPOSITE[direction]] = false;
}

function distanceMap(width: number, height: number, cells: MazeCell[], start: Point) {
  const result = new Map<string, number>([[pointKey(start), 0]]);
  const queue = [start];
  while (queue.length) {
    const current = queue.shift()!;
    const cell = cells[current.y * width + current.x];
    for (const direction of DIRS) {
      if (cell.walls[direction]) continue;
      const next = { x: current.x + DELTA[direction].x, y: current.y + DELTA[direction].y };
      if (!inBounds(width, height, next) || result.has(pointKey(next))) continue;
      result.set(pointKey(next), result.get(pointKey(current))! + 1);
      queue.push(next);
    }
  }
  return result;
}

function farthestBoundary(width: number, height: number, distances: Map<string, number>) {
  let best: Point = { x: 0, y: 0 }; let bestDistance = -1;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    if (x !== 0 && y !== 0 && x !== width - 1 && y !== height - 1) continue;
    const distance = distances.get(pointKey({ x, y })) ?? -1;
    if (distance > bestDistance) { best = { x, y }; bestDistance = distance; }
  }
  return { point: best, distance: bestDistance };
}

function outwardFor(width: number, height: number, p: Point): Direction {
  if (p.x === 0) return "W"; if (p.x === width - 1) return "E"; if (p.y === 0) return "N"; return "S";
}

function smell(type: SmellType, intensity: number) { return intensity > 0.08 ? [{ type, intensity: Math.min(1, intensity) }] : []; }

function applyEnvironment(maze: Maze, spec: LevelSpec) {
  const exitDistances = distanceMap(maze.width, maze.height, maze.cells, maze.exit.cell);
  const rng = new SeededRandom(spec.seed ^ 0x93c467);
  const decoy = maze.cells[rng.int(maze.cells.length)];
  const decoyDistances = distanceMap(maze.width, maze.height, maze.cells, decoy);

  for (const cell of maze.cells) {
    const exitDistance = exitDistances.get(pointKey(cell)) ?? 99;
    const decoyDistance = decoyDistances.get(pointKey(cell)) ?? 99;
    const exitInfluence = Math.exp(-exitDistance / 6);
    const decoyInfluence = Math.exp(-decoyDistance / 4);
    let temperature = spec.baseTemperature;
    let humidity = spec.baseHumidity;
    let smells: Environment["smells"] = [];
    if (spec.theme === "volcano") {
      temperature = spec.baseTemperature - 15 * exitInfluence - 18 * decoyInfluence;
      humidity = spec.baseHumidity + 28 * exitInfluence + 65 * decoyInfluence;
      smells = [...smell("grass", exitInfluence), ...smell("wet_soil", decoyInfluence)];
    } else if (spec.theme === "plains") {
      temperature = spec.baseTemperature - 4 * exitInfluence;
      humidity = spec.baseHumidity - 18 * exitInfluence + 20 * decoyInfluence;
      smells = [...smell("grass", exitInfluence), ...smell("stone", decoyInfluence)];
    } else {
      temperature = spec.baseTemperature + 18 * exitInfluence + 22 * decoyInfluence;
      humidity = spec.baseHumidity + 16 * exitInfluence - 20 * decoyInfluence;
      smells = [...smell("wet_soil", exitInfluence), ...smell("stone", decoyInfluence)];
    }

    let windFrom: Direction | null = null; let best = exitDistance;
    for (const direction of DIRS) {
      if (cell.walls[direction]) continue;
      const next = { x: cell.x + DELTA[direction].x, y: cell.y + DELTA[direction].y };
      const d = exitDistances.get(pointKey(next)) ?? 999;
      if (d < best) { best = d; windFrom = direction; }
    }
    cell.environment = {
      temperature: Math.round(temperature * 10) / 10,
      humidity: Math.round(Math.max(0, Math.min(100, humidity))),
      smells: smells.sort((a, b) => b.intensity - a.intensity).slice(0, 2),
      wind: { from: windFrom, strength: Math.round(Math.min(1, 0.12 + exitInfluence * 0.88) * 100) / 100 }
    };
  }
}

export function generateMaze(spec: LevelSpec, seed = spec.seed): Maze {
  const rng = new SeededRandom(seed);
  const cells: MazeCell[] = Array.from({ length: spec.width * spec.height }, (_, i) => ({
    x: i % spec.width, y: Math.floor(i / spec.width), walls: walls(), environment: blankEnvironment()
  }));
  const start = { x: Math.floor(spec.width / 2), y: Math.floor(spec.height / 2) };
  const visited = new Set([pointKey(start)]); const stack = [start];
  while (stack.length) {
    const current = stack[stack.length - 1];
    const choices = rng.shuffle(neighbors(spec.width, spec.height, current).filter(({ point }) => !visited.has(pointKey(point))));
    if (!choices.length) { stack.pop(); continue; }
    const choice = choices[0]; carve(cells, spec.width, current, choice.point, choice.direction);
    visited.add(pointKey(choice.point)); stack.push(choice.point);
  }
  const candidates: Array<{ a: Point; b: Point; direction: Direction }> = [];
  for (const cell of cells) for (const direction of ["E", "S"] as Direction[]) {
    const next = { x: cell.x + DELTA[direction].x, y: cell.y + DELTA[direction].y };
    if (inBounds(spec.width, spec.height, next) && cell.walls[direction]) candidates.push({ a: cell, b: next, direction });
  }
  rng.shuffle(candidates).slice(0, Math.round(candidates.length * spec.loopRatio)).forEach(({ a, b, direction }) => carve(cells, spec.width, a, b, direction));
  const distances = distanceMap(spec.width, spec.height, cells, start);
  const farthest = farthestBoundary(spec.width, spec.height, distances);
  const outward = outwardFor(spec.width, spec.height, farthest.point);
  cells[farthest.point.y * spec.width + farthest.point.x].walls[outward] = false;
  const maze: Maze = { width: spec.width, height: spec.height, seed, cells, start, exit: { cell: farthest.point, outward }, shortestSteps: farthest.distance + 1 };
  applyEnvironment(maze, { ...spec, seed });
  return maze;
}

export function validateMaze(maze: Maze) {
  const errors: string[] = [];
  for (const cell of maze.cells) for (const direction of DIRS) {
    const next = { x: cell.x + DELTA[direction].x, y: cell.y + DELTA[direction].y };
    if (inBounds(maze.width, maze.height, next) && cell.walls[direction] !== cellAt(maze, next).walls[OPPOSITE[direction]]) errors.push(`牆壁不一致 ${pointKey(cell)} ${direction}`);
  }
  const reachable = distanceMap(maze.width, maze.height, maze.cells, maze.start);
  if (reachable.size !== maze.cells.length) errors.push("迷宮並非全部連通");
  return errors;
}
