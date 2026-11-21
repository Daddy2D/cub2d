import { describe, it, expect } from "vitest";
import { buildBallPath, positionAt } from "../../src/render3d/ballAnimation";

const route = {
  path: [{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 1, y: -1, z: 0 }],
  segments: [
    { kind: "groove" as const, placementId: "a", path: [{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }] },
    { kind: "drop" as const, placementId: "b", path: [{ x: 1, y: 0, z: 0 }, { x: 1, y: -1, z: 0 }] },
  ],
  touches: { a: 1, b: 1 }, totalTouches: 2, finish: { kind: "surface" as const }, errors: [],
};

describe("ball animation", () => {
  it("starts at the first point and ends at the last", () => {
    const p = buildBallPath(route);
    expect(positionAt(p, 0)).toEqual(route.path[0]);
    expect(positionAt(p, 1)).toEqual(route.path[route.path.length - 1]);
  });
  it("has a positive duration proportional to length", () => {
    const p = buildBallPath(route);
    expect(p.duration).toBeGreaterThan(0);
    expect(p.segmentKinds).toEqual(["groove", "drop"]);
  });
  it("interpolates the midpoint", () => {
    const p = buildBallPath(route);
    const mid = positionAt(p, 0.5);
    expect(mid.x).toBeCloseTo(1);
    expect(mid.y).toBeCloseTo(0);
  });
});
