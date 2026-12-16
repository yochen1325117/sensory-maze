import { describe, expect, it } from "vitest";
import { generateMaze, cellAt } from "./core";
import { initialGameState, move, startGame } from "./game";
import { LEVELS } from "./levels";
import { DIRS } from "./types";

describe("game rules", () => {
  it("does not count a collision as a step", () => {
    const maze = generateMaze(LEVELS[0]); let state = startGame(initialGameState(maze, LEVELS[0].id), maze, 1);
    const wall = DIRS.find((direction) => cellAt(maze, state.position).walls[direction]);
    if (wall) expect(move(state, maze, wall, 2).steps).toBe(0);
  });
  it("does not map cells crossed while running", () => {
    const maze = generateMaze(LEVELS[0]); let state = startGame(initialGameState(maze, LEVELS[0].id), maze, 1);
    const open = DIRS.find((direction) => !cellAt(maze, state.position).walls[direction])!;
    const before = Object.keys(state.map).length; state = move({ ...state, mode: "run" }, maze, open, 2);
    expect(Object.keys(state.map)).toHaveLength(before); expect(Object.keys(state.visited).length).toBeGreaterThan(1);
  });
});
