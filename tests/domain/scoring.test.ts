import { describe, it, expect } from "vitest";
import { computeScore } from "../../src/domain/scoring";
import { makeProject } from "../fixtures";
import type { RouteResult } from "../../src/domain/solver";

const route = (partial: Partial<RouteResult> = {}): RouteResult => ({
  path: [],
  segments: [],
  touches: {},
  totalTouches: 0,
  finish: null,
  errors: [],
  ...partial,
});

describe("score", () => {
  it("uses 2 × touches + functional cubes", () => {
    const p = makeProject([
      { id: "a", type: 2, cell: { col: 1, row: 1, level: 1 }, rotation: 0, flipped: false },
      { id: "b", type: 2, cell: { col: 2, row: 1, level: 1 }, rotation: 0, flipped: false },
    ]);
    expect(computeScore(p, route({ touches: { a: 1, b: 1 } }))).toEqual({
      cubes: 2,
      touches: 2,
      touchPoints: 4,
      total: 6,
    });
  });
  it("counts route cubes and their support columns, not decorative cubes", () => {
    const p = makeProject([
      { id: "s", type: 11, cell: { col: 1, row: 1, level: 2 }, rotation: 0, flipped: false },
      { id: "base", type: 1, cell: { col: 1, row: 1, level: 1 }, rotation: 0, flipped: false },
      { id: "deco", type: 2, cell: { col: 3, row: 1, level: 1 }, rotation: 0, flipped: false },
    ]);
    expect(computeScore(p, route({ touches: { s: 1 } }))).toMatchObject({
      cubes: 2,
      touchPoints: 2,
      total: 4,
    });
  });
  it("counts the whole support column under a functional cube", () => {
    const p = makeProject([
      { id: "s", type: 11, cell: { col: 1, row: 1, level: 3 }, rotation: 0, flipped: false },
      { id: "b2", type: 1, cell: { col: 1, row: 1, level: 2 }, rotation: 0, flipped: false },
      { id: "b1", type: 1, cell: { col: 1, row: 1, level: 1 }, rotation: 0, flipped: false },
      { id: "deco", type: 1, cell: { col: 4, row: 1, level: 1 }, rotation: 0, flipped: false },
    ]);
    expect(computeScore(p, route({ touches: { s: 1 } })).cubes).toBe(3);
  });
  it("counts a finish MK and the cubes below it", () => {
    const p = makeProject([
      { id: "mk", type: "MK", cell: { col: 2, row: 1, level: 2 }, rotation: 0, flipped: false },
      { id: "base", type: 1, cell: { col: 2, row: 1, level: 1 }, rotation: 0, flipped: false },
      { id: "deco", type: 1, cell: { col: 4, row: 1, level: 1 }, rotation: 0, flipped: false },
    ]);
    expect(
      computeScore(p, route({ finish: { kind: "mk", cell: { col: 2, row: 1, level: 2 } } })).cubes,
    ).toBe(2);
  });
  it("counts a covered-groove touch for both cubes", () => {
    const p = makeProject([
      { id: "low", type: 2, cell: { col: 1, row: 1, level: 1 }, rotation: 0, flipped: false },
      { id: "up", type: 3, cell: { col: 1, row: 1, level: 2 }, rotation: 0, flipped: false },
    ]);
    expect(computeScore(p, route({ touches: { low: 1, up: 1 } })).touchPoints).toBe(4);
  });
  it("gives zero for cubes that are only decorative", () => {
    const p = makeProject([
      { id: "u", type: 1, cell: { col: 1, row: 1, level: 1 }, rotation: 0, flipped: false },
    ]);
    expect(computeScore(p, route()).total).toBe(0);
  });
});
