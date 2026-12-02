import { describe, it, expect } from "vitest";
import { evaluate } from "../../src/domain/evaluate";
import { makeProject } from "../fixtures";

const start = (placementId: string, side: any = "W") => ({ placementId, side });

describe("evaluate", () => {
  it("marks a valid 11 → MK work as working", () => {
    const p = makeProject([
      { id: "s", type: 11, cell: { col: 1, row: 1, level: 1 }, rotation: 0, flipped: false },
      { id: "mk", type: "MK", cell: { col: 2, row: 1, level: 1 }, rotation: 0, flipped: false },
    ], { start: start("s") });
    const e = evaluate(p);
    expect(e.status).toBe("working");
    expect(e.errors).toEqual([]);
    expect(e.score.total).toBeGreaterThan(0);
  });
  it("marks a surface exit as working", () => {
    const p = makeProject([
      { id: "s", type: 12, cell: { col: 1, row: 1, level: 2 }, rotation: 0, flipped: false },
      { id: "base", type: 1, cell: { col: 1, row: 1, level: 1 }, rotation: 0, flipped: false },
      { id: "low", type: 2, cell: { col: 2, row: 1, level: 1 }, rotation: 0, flipped: false },
    ], { start: start("s") });
    const e = evaluate(p);
    expect(e.status).toBe("working");
    expect(e.route.finish?.kind).toBe("surface");
    expect(e.errors).toEqual([]);
  });
  it("marks a 12 roll-out onto the surface as working", () => {
    const p = makeProject([
      { id: "s", type: 12, cell: { col: 1, row: 1, level: 2 }, rotation: 0, flipped: false },
      { id: "base", type: 1, cell: { col: 1, row: 1, level: 1 }, rotation: 0, flipped: false },
    ], { start: start("s") });
    const e = evaluate(p);
    expect(e.status).toBe("working");
    expect(e.route.finish?.kind).toBe("surface");
    expect(e.errors).toEqual([]);
  });
  it("marks a descending tunnel roll-out from 7 as working", () => {
    const p = makeProject([
      { id: "s", type: 11, cell: { col: 1, row: 1, level: 2 }, rotation: 0, flipped: false },
      { id: "sbase", type: 1, cell: { col: 1, row: 1, level: 1 }, rotation: 0, flipped: false },
      { id: "seven", type: 7, cell: { col: 2, row: 1, level: 2 }, rotation: 90, flipped: false },
      { id: "sevenbase", type: 1, cell: { col: 2, row: 1, level: 1 }, rotation: 0, flipped: false },
    ], { start: start("s") });
    const e = evaluate(p);
    expect(e.status).toBe("working");
    expect(e.route.finish?.kind).toBe("surface");
    expect(e.errors).toEqual([]);
  });
  it("marks a level-2 tunnel without continuation as a fall", () => {
    const p = makeProject([
      { id: "s", type: 11, cell: { col: 1, row: 1, level: 2 }, rotation: 0, flipped: false },
      { id: "sbase", type: 1, cell: { col: 1, row: 1, level: 1 }, rotation: 0, flipped: false },
      { id: "n", type: 2, cell: { col: 2, row: 1, level: 2 }, rotation: 0, flipped: false },
      { id: "nbase", type: 1, cell: { col: 2, row: 1, level: 1 }, rotation: 0, flipped: false },
    ], { start: start("s") });
    const e = evaluate(p);
    expect(e.status).toBe("not-working");
    expect(e.route.finish).toBeNull();
    expect(e.errors).toContainEqual(expect.objectContaining({ code: "fall" }));
  });
  it("marks a missing start as not working", () => {
    const e = evaluate(makeProject([]));
    expect(e.status).toBe("not-working");
    expect(e.errors).toContainEqual(expect.objectContaining({ code: "no-start" }));
  });
  it("does not score a floating cube", () => {
    const p = makeProject([
      { id: "a", type: 2, cell: { col: 1, row: 1, level: 2 }, rotation: 0, flipped: false },
    ]);
    const e = evaluate(p);
    expect(e.status).toBe("not-working");
    expect(e.errors).toContainEqual(expect.objectContaining({ code: "floating" }));
    expect(e.score.cubes).toBe(0);
  });
  it("does not score decorative cubes when inventory is overrun", () => {
    const p = makeProject(Array.from({ length: 7 }, (_, i) => ({
      id: `e${i}`, type: 11 as const, cell: { col: i + 1, row: 1, level: 1 }, rotation: 0 as const, flipped: false,
    })));
    const e = evaluate(p);
    expect(e.status).toBe("not-working");
    expect(e.errors).toContainEqual(expect.objectContaining({ code: "inventory" }));
    expect(e.score.cubes).toBe(0);
  });
  it("marks a start under a cube as not working", () => {
    const p = makeProject([
      { id: "s", type: 11, cell: { col: 1, row: 1, level: 1 }, rotation: 0, flipped: false },
      { id: "top", type: 1, cell: { col: 1, row: 1, level: 2 }, rotation: 0, flipped: false },
    ], { start: start("s") });
    const e = evaluate(p);
    expect(e.status).toBe("not-working");
    expect(e.errors).toContainEqual(expect.objectContaining({ code: "start-covered" }));
  });
});
