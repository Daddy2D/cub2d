import { describe, it, expect } from "vitest";
import { solve, stateKey, visitedLoop } from "../../src/domain/solver";
import { makeProject } from "../fixtures";

const start = (placementId: string, side: any = "W") => ({ placementId, side });

describe("solver", () => {
  it("starts on 11 from the west, drops, and exits into the east tunnel", () => {
    const p = makeProject([
      { id: "s", type: 11, cell: { col: 1, row: 1, level: 2 }, rotation: 0, flipped: false },
      { id: "n", type: 2, cell: { col: 2, row: 1, level: 2 }, rotation: 0, flipped: false },
      { id: "mk", type: "MK", cell: { col: 3, row: 1, level: 2 }, rotation: 0, flipped: false },
    ], { start: start("s") });
    const r = solve(p);
    expect(r.errors).toEqual([]);
    expect(r.segments.some((s) => s.kind === "drop" && s.placementId === "s")).toBe(true);
    expect(r.touches.s).toBe(1);
    expect(r.touches.n).toBeGreaterThanOrEqual(1);
  });
  it("12 exits east into a lower neighbour groove", () => {
    const p = makeProject([
      { id: "s", type: 12, cell: { col: 1, row: 1, level: 2 }, rotation: 0, flipped: false },
      { id: "n", type: 2, cell: { col: 2, row: 1, level: 1 }, rotation: 0, flipped: false },
      { id: "m", type: 2, cell: { col: 3, row: 1, level: 1 }, rotation: 0, flipped: false },
    ], { start: start("s") });
    const r = solve(p);
    expect(r.errors).toEqual([]);
    expect(r.touches.s).toBe(1);
    expect(r.touches.n).toBeGreaterThanOrEqual(1);
  });
  it("does not depend on the order cubes were placed", () => {
    const placements = [
      { id: "s", type: 11 as const, cell: { col: 1, row: 1, level: 2 }, rotation: 0 as const, flipped: false },
      { id: "n", type: 2 as const, cell: { col: 2, row: 1, level: 2 }, rotation: 0 as const, flipped: false },
      { id: "mk", type: "MK" as const, cell: { col: 3, row: 1, level: 2 }, rotation: 0 as const, flipped: false },
    ];
    const forward = makeProject(placements, { start: start("s") });
    const reversed = makeProject([...placements].reverse(), { start: start("s") });
    expect(solve(forward).finish?.kind).toBe("mk");
    expect(solve(reversed).finish?.kind).toBe("mk");
    expect(solve(reversed).errors).toEqual([]);
  });
  it("returns absolute route points and the correct level", () => {
    const p = makeProject([
      { id: "s", type: 11, cell: { col: 1, row: 1, level: 2 }, rotation: 0, flipped: false },
      { id: "n", type: 2, cell: { col: 2, row: 1, level: 2 }, rotation: 0, flipped: false },
      { id: "mk", type: "MK", cell: { col: 3, row: 1, level: 2 }, rotation: 0, flipped: false },
    ], { start: start("s") });
    const r = solve(p);
    const tunnel = r.segments.find((segment) => segment.placementId === "n");
    expect(tunnel).toBeTruthy();
    expect(Math.min(...tunnel!.path.map((point) => point.x))).toBeGreaterThanOrEqual(1);
    expect(Math.max(...tunnel!.path.map((point) => point.x))).toBeGreaterThanOrEqual(2);
    expect(r.path.every((point) => point.z > 1)).toBe(true);
  });
  it("keeps a level-2 drop continuous at every column", () => {
    for (const col of [1, 2, 5]) {
      const p = makeProject([
        { id: "s", type: 12, cell: { col, row: 1, level: 2 }, rotation: 0, flipped: false },
        { id: "n", type: 2, cell: { col: col + 1, row: 1, level: 1 }, rotation: 0, flipped: false },
        { id: "mk", type: "MK", cell: { col: col + 2, row: 1, level: 1 }, rotation: 0, flipped: false },
      ], { start: start("s") });
      const r = solve(p);
      expect(r.errors).toEqual([]);
      expect(r.finish?.kind).toBe("mk");
      const drop = r.segments.find((segment) => segment.placementId === "s" && segment.kind === "drop");
      expect(drop).toBeTruthy();
      expect(drop!.path[0].z).toBe(2);
      expect(drop!.path[drop!.path.length - 1].z).toBe(1);
      for (let index = 1; index < r.path.length; index += 1) {
        const a = r.path[index - 1];
        const b = r.path[index];
        expect(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)).toBeLessThan(1.05);
      }
    }
  });
  it("12 aims its drop to a lower groove after rotation", () => {
    const p = makeProject([
      { id: "s", type: 12, cell: { col: 1, row: 1, level: 2 }, rotation: 90, flipped: false },
      { id: "n", type: 2, cell: { col: 1, row: 2, level: 1 }, rotation: 90, flipped: false },
    ], { start: start("s") });
    const r = solve(p);
    expect(r.errors).toEqual([]);
    expect(r.finish?.kind).toBe("surface");
  });
  it("starts 11/12 opposite the drop regardless of the stored side", () => {
    const p = makeProject([
      { id: "s", type: 12, cell: { col: 1, row: 1, level: 2 }, rotation: 90, flipped: false },
      { id: "n", type: 2, cell: { col: 1, row: 2, level: 1 }, rotation: 90, flipped: false },
    ], { start: start("s", "E") });
    const r = solve(p);
    expect(r.errors).toEqual([]);
    const first = r.segments.find((s) => s.placementId === "s" && s.kind === "groove");
    expect(first?.path[0].y).toBe(0);
    const drop = r.segments.find((s) => s.placementId === "s" && s.kind === "drop");
    expect(drop?.path[drop.path.length - 1].y).toBe(-1);
  });
  it("routes a drop east instead of backwards through the cube below", () => {
    const p = makeProject([
      { id: "s", type: 12, cell: { col: 3, row: 2, level: 2 }, rotation: 0, flipped: false },
      { id: "below", type: 2, cell: { col: 3, row: 2, level: 1 }, rotation: 0, flipped: false },
      { id: "east", type: 2, cell: { col: 4, row: 2, level: 1 }, rotation: 0, flipped: false },
      { id: "next", type: 2, cell: { col: 5, row: 2, level: 1 }, rotation: 0, flipped: false },
      { id: "mk", type: "MK", cell: { col: 6, row: 2, level: 1 }, rotation: 0, flipped: false },
    ], { start: start("s") });
    const r = solve(p);
    expect(r.errors).toEqual([]);
    expect(r.finish?.kind).toBe("mk");
    expect(r.segments.some((s) => s.placementId === "east")).toBe(true);
    expect(r.segments.some((s) => s.placementId === "below")).toBe(false);
  });
  it("7 descends into a lower south groove", () => {
    const p = makeProject([
      { id: "s", type: 11, cell: { col: 1, row: 1, level: 2 }, rotation: 0, flipped: false },
      { id: "sbase", type: 1, cell: { col: 1, row: 1, level: 1 }, rotation: 0, flipped: false },
      { id: "seven", type: 7, cell: { col: 2, row: 1, level: 2 }, rotation: 90, flipped: false },
      { id: "sevenbase", type: 1, cell: { col: 2, row: 1, level: 1 }, rotation: 0, flipped: false },
      { id: "low", type: 2, cell: { col: 2, row: 2, level: 1 }, rotation: 90, flipped: false },
    ], { start: start("s") });
    const r = solve(p);
    expect(r.segments.some((x) => x.kind === "tunnel" && x.placementId === "seven")).toBe(true);
  });
  it("12 rolls out onto the surface when the lower cell is empty", () => {
    const p = makeProject([
      { id: "s", type: 12, cell: { col: 1, row: 1, level: 2 }, rotation: 0, flipped: false },
      { id: "base", type: 1, cell: { col: 1, row: 1, level: 1 }, rotation: 0, flipped: false },
    ], { start: start("s") });
    const r = solve(p);
    expect(r.errors).toEqual([]);
    expect(r.finish).toEqual({ kind: "surface", cell: { col: 2, row: 1, level: 1 } });
  });
  it("rolls 7 out onto the surface when its descending tunnel has no lower cube", () => {
    const p = makeProject([
      { id: "s", type: 11, cell: { col: 1, row: 1, level: 2 }, rotation: 0, flipped: false },
      { id: "sbase", type: 1, cell: { col: 1, row: 1, level: 1 }, rotation: 0, flipped: false },
      { id: "seven", type: 7, cell: { col: 2, row: 1, level: 2 }, rotation: 90, flipped: false },
      { id: "sevenbase", type: 1, cell: { col: 2, row: 1, level: 1 }, rotation: 0, flipped: false },
    ], { start: start("s") });
    const r = solve(p);
    expect(r.errors).toEqual([]);
    expect(r.finish).toEqual({ kind: "surface", cell: { col: 2, row: 2, level: 1 } });
  });
  it("reports a fall after a straight tunnel with no continuation", () => {    const p = makeProject([
      { id: "s", type: 11, cell: { col: 1, row: 1, level: 2 }, rotation: 0, flipped: false },
      { id: "sbase", type: 1, cell: { col: 1, row: 1, level: 1 }, rotation: 0, flipped: false },
      { id: "n", type: 2, cell: { col: 2, row: 1, level: 2 }, rotation: 0, flipped: false },
      { id: "nbase", type: 1, cell: { col: 2, row: 1, level: 1 }, rotation: 0, flipped: false },
    ], { start: start("s") });
    const r = solve(p);
    expect(r.finish).toBeNull();
    expect(r.errors[0].code).toBe("fall");
  });
  it("reports a fall when 11's drop has no tunnel", () => {
    const p = makeProject([
      { id: "s", type: 11, cell: { col: 1, row: 1, level: 1 }, rotation: 0, flipped: false },
    ], { start: start("s") });
    const r = solve(p);
    expect(r.finish).toBeNull();
    expect(r.errors[0].code).toBe("fall");
  });
  it("reports a missing start", () => {
    const r = solve(makeProject([]));
    expect(r.errors[0].code).toBe("no-start");
  });
  it("reports an invalid start on cube 2", () => {
    const p = makeProject([{ id: "a", type: 2, cell: { col: 1, row: 1, level: 1 }, rotation: 0, flipped: false }], { start: start("a") });
    expect(solve(p).errors[0].code).toBe("start-invalid");
  });
  it("rejects a flipped 11/12 as the start", () => {
    const p = makeProject([
      { id: "s", type: 11, cell: { col: 1, row: 1, level: 1 }, rotation: 0, flipped: true },
    ], { start: start("s") });
    expect(solve(p).errors[0].code).toBe("start-invalid");
  });
  it("finishes on MK", () => {
    const p = makeProject([
      { id: "s", type: 11, cell: { col: 1, row: 1, level: 2 }, rotation: 0, flipped: false },
      { id: "mk", type: "MK", cell: { col: 2, row: 1, level: 2 }, rotation: 0, flipped: false },
    ], { start: start("s") });
    const r = solve(p);
    expect(r.finish?.kind).toBe("mk");
  });
  it("finishes on the table after a drop to level 1", () => {
    const p = makeProject([
      { id: "s", type: 12, cell: { col: 1, row: 1, level: 2 }, rotation: 0, flipped: false },
      { id: "base", type: 1, cell: { col: 1, row: 1, level: 1 }, rotation: 0, flipped: false },
      { id: "low", type: 2, cell: { col: 2, row: 1, level: 1 }, rotation: 0, flipped: false },
    ], { start: start("s") });
    expect(solve(p).finish?.kind).toBe("surface");
  });
  it("detects a repeated directed state as a loop", () => {
    const visited = new Set<string>();
    const key = stateKey("a", "g1", "E");
    expect(visitedLoop(visited, key)).toBe(false);
    visited.add(key);
    expect(visitedLoop(visited, key)).toBe(true);
  });
  it("passes an invisible groove and touches both cubes", () => {
    const p = makeProject([
      { id: "s", type: 12, cell: { col: 1, row: 1, level: 2 }, rotation: 0, flipped: false },
      { id: "sbase", type: 1, cell: { col: 1, row: 1, level: 1 }, rotation: 0, flipped: false },
      { id: "low", type: 2, cell: { col: 2, row: 1, level: 1 }, rotation: 0, flipped: false },
      { id: "up", type: 3, cell: { col: 2, row: 1, level: 2 }, rotation: 0, flipped: true },
    ], { start: start("s") });
    const r = solve(p);
    expect(r.errors).toEqual([]);
    expect(r.touches.low).toBe(1);
    expect(r.touches.up).toBe(1);
  });
  it("blocks a covered groove without a matching bottom groove", () => {
    const p = makeProject([
      { id: "s", type: 12, cell: { col: 1, row: 1, level: 2 }, rotation: 0, flipped: false },
      { id: "low", type: 2, cell: { col: 2, row: 1, level: 1 }, rotation: 0, flipped: false },
      { id: "up", type: 4, cell: { col: 2, row: 1, level: 2 }, rotation: 0, flipped: false },
    ], { start: start("s") });
    expect(solve(p).errors[0].code).toBe("blocked");
  });
  it("builds a stable directed state key", () => {
    expect(stateKey("a", "g1", "E")).toBe(stateKey("a", "g1", "E"));
    expect(stateKey("a", "g1", "E")).not.toBe(stateKey("a", "g1", "W"));
  });
});
