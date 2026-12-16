import { describe, expect, it } from "vitest";
import { generateMaze, validateMaze } from "./core";
import { LEVELS } from "./levels";

describe("maze generator", () => {
  it("is deterministic for the same level and seed", () => {
    const a = generateMaze(LEVELS[0]); const b = generateMaze(LEVELS[0]);
    expect(a.cells.map((cell) => cell.walls)).toEqual(b.cells.map((cell) => cell.walls));
    expect(a.exit).toEqual(b.exit);
  });
  it.each(LEVELS)("creates a connected and consistent $title maze", (level) => {
    const maze = generateMaze(level); expect(validateMaze(maze)).toEqual([]); expect(maze.shortestSteps).toBeGreaterThan(10);
  });
});
