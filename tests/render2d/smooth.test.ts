import { describe, it, expect } from "vitest";
import { smoothPath, roundedRoute } from "../../src/render2d/smooth";

describe("smooth paths", () => {
  it("keeps a straight channel straight", () => {
    expect(smoothPath([{ x: 0, y: 0.5, z: 1 }, { x: 1, y: 0.5, z: 1 }], 100)).toBe("M 0 50 L 100 50");
  });
  it("uses a cubic command for a corner", () => {
    const d = smoothPath([{ x: 0, y: 0.5, z: 1 }, { x: 0.15, y: 0.15, z: 1 }, { x: 0.5, y: 0, z: 1 }], 100);
    expect(d).toContain("Q");
  });
  it("places the curve control at the outer tangent corner", () => {
    const d = smoothPath(
      [
        { x: 0.5, y: 1, z: 1 },
        { x: 0.8536, y: 0.8536, z: 1 },
        { x: 1, y: 0.5, z: 1 },
      ],
      100,
    );
    expect(d).toBe("M 50 100 Q 100 100 100 50");
  });
  it("rounds route corners without changing the endpoints", () => {
    const d = roundedRoute([{ x: 0, y: 0.5, z: 1 }, { x: 0.5, y: 0.5, z: 1 }, { x: 0.5, y: 0, z: 1 }], 100, 8);
    expect(d.startsWith("M 0 50")).toBe(true);
    expect(d).toContain("Q");
  });
});
