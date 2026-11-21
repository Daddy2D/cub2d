import { describe, it, expect } from "vitest";
import { computeScore } from "../../src/domain/scoring";
import { makeProject } from "../fixtures";

describe("score", () => {
  it("uses 2 × touches + cubes", () => {
    const p = makeProject([
      { id: "a", type: 2, cell: { col: 1, row: 1, level: 1 }, rotation: 0, flipped: false },
      { id: "b", type: 2, cell: { col: 2, row: 1, level: 1 }, rotation: 0, flipped: false },
    ]);
    expect(computeScore(p, { a: 1, b: 1 })).toEqual({ cubes: 2, touches: 2, touchPoints: 4, total: 6 });
  });
  it("counts U, MK, and untouched cubes", () => {
    const p = makeProject([
      { id: "u", type: 1, cell: { col: 1, row: 1, level: 1 }, rotation: 0, flipped: false },
      { id: "mk", type: "MK", cell: { col: 2, row: 1, level: 1 }, rotation: 0, flipped: false },
    ]);
    expect(computeScore(p, {}).total).toBe(2);
  });
  it("counts a covered-groove touch for both cubes", () => {
    const p = makeProject([
      { id: "low", type: 2, cell: { col: 1, row: 1, level: 1 }, rotation: 0, flipped: false },
      { id: "up", type: 3, cell: { col: 1, row: 1, level: 2 }, rotation: 0, flipped: false },
    ]);
    expect(computeScore(p, { low: 1, up: 1 }).touchPoints).toBe(4);
  });
});
