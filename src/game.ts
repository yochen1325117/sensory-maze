import { cellAt } from "./core";
import { DELTA, pointKey, type Direction, type GameState, type MapMemory, type Maze, type Point } from "./types";

export const initialGameState = (maze: Maze, levelId: string): GameState => ({
  phase: "briefing", levelId, seed: maze.seed, position: maze.start, mode: "walk", map: {}, visited: { [pointKey(maze.start)]: true }, elapsedMs: 0, startedAt: null, steps: 0, walkSteps: 0, runSteps: 0
});

export function recordCell(map: MapMemory, maze: Maze, position: Point): MapMemory {
  return { ...map, [pointKey(position)]: { ...map[pointKey(position)], walls: { ...cellAt(maze, position).walls } } };
}

export function move(state: GameState, maze: Maze, direction: Direction, now = Date.now()): GameState {
  if (state.phase !== "playing") return state;
  const current = cellAt(maze, state.position);
  if (current.walls[direction]) return state;
  const next = { x: state.position.x + DELTA[direction].x, y: state.position.y + DELTA[direction].y };
  const leavesMaze = next.x < 0 || next.y < 0 || next.x >= maze.width || next.y >= maze.height;
  if (leavesMaze) {
    if (pointKey(state.position) !== pointKey(maze.exit.cell) || direction !== maze.exit.outward) return state;
    return { ...state, phase: "completed", steps: state.steps + 1, elapsedMs: state.elapsedMs + (state.startedAt ? now - state.startedAt : 0), startedAt: null };
  }
  const isWalk = state.mode === "walk";
  return {
    ...state, position: next, map: isWalk ? recordCell(state.map, maze, next) : state.map,
    visited: { ...state.visited, [pointKey(next)]: true }, steps: state.steps + 1,
    walkSteps: state.walkSteps + (isWalk ? 1 : 0), runSteps: state.runSteps + (isWalk ? 0 : 1)
  };
}

export const startGame = (state: GameState, maze: Maze, now = Date.now()): GameState => ({ ...state, phase: "playing", map: recordCell(state.map, maze, state.position), startedAt: now });
export const elapsed = (state: GameState, now = Date.now()) => state.elapsedMs + (state.phase === "playing" && state.startedAt ? now - state.startedAt : 0);
