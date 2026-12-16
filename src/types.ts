export type Direction = "N" | "E" | "S" | "W";
export type Point = { x: number; y: number };
export type Walls = Record<Direction, boolean>;

export type SmellType = "sulfur" | "wet_soil" | "grass" | "frost" | "stone";
export type Environment = {
  temperature: number;
  humidity: number;
  smells: Array<{ type: SmellType; intensity: number }>;
  wind: { from: Direction | null; strength: number; turbulent?: boolean };
};

export type MazeCell = Point & { walls: Walls; environment: Environment };
export type Maze = {
  width: number;
  height: number;
  seed: number;
  cells: MazeCell[];
  start: Point;
  exit: { cell: Point; outward: Direction };
  shortestSteps: number;
};

export type ThemeId = "volcano" | "plains" | "frozen";
export type LevelSpec = {
  id: string;
  title: string;
  theme: ThemeId;
  intro: string;
  objective: string;
  hint: string;
  width: number;
  height: number;
  loopRatio: number;
  seed: number;
  baseTemperature: number;
  baseHumidity: number;
};

export type MarkerKind = "question" | "deadEnd" | "suspectedExit" | "wind" | "cold" | "smell";
export type Marker = { kind: MarkerKind; note?: string };
export type MapMemory = Record<string, { walls: Walls; marker?: Marker }>;
export type GameMode = "walk" | "run";
export type GamePhase = "briefing" | "playing" | "paused" | "completed";
export type GameState = {
  phase: GamePhase;
  levelId: string;
  seed: number;
  position: Point;
  mode: GameMode;
  map: MapMemory;
  visited: Record<string, true>;
  elapsedMs: number;
  startedAt: number | null;
  steps: number;
  walkSteps: number;
  runSteps: number;
};

export const DIRS: Direction[] = ["N", "E", "S", "W"];
export const DELTA: Record<Direction, Point> = {
  N: { x: 0, y: -1 }, E: { x: 1, y: 0 }, S: { x: 0, y: 1 }, W: { x: -1, y: 0 }
};
export const OPPOSITE: Record<Direction, Direction> = { N: "S", E: "W", S: "N", W: "E" };
export const pointKey = ({ x, y }: Point) => `${x},${y}`;
