import { describe, it, expect } from "vitest";
import { buildSymbolModel, channelPathToSvg } from "../../src/render2d/notation";

describe("notation", () => {
  it("draws cube 2 with a groove and a dashed tunnel", () => {
    const m = buildSymbolModel(2, { rotation: 0, flipped: false }, false);
    expect(m.symbol).toBe("2");
    expect(m.top.some((c) => c.kind === "groove" && !c.dashed)).toBe(true);
    expect(m.tunnels.some((c) => c.kind === "tunnel" && c.dashed)).toBe(true);
  });
  it("draws a flipped cube 2 bottom groove as a thin cover, not a white groove", () => {
    const m = buildSymbolModel(2, { rotation: 0, flipped: true }, true);
    expect(m.top).toHaveLength(0);
    expect(m.bottom.some((c) => c.kind === "cover" && !c.dashed)).toBe(true);
  });
  it("marks a covered top groove as a cover line", () => {
    const m = buildSymbolModel(2, { rotation: 0, flipped: false }, true);
    expect(m.top.some((c) => c.kind === "cover")).toBe(true);
  });
  it("draws cube 3 bottom groove only when it is used as a cover", () => {
    const m = buildSymbolModel(3, { rotation: 0, flipped: false }, true);
    expect(m.top.length).toBeGreaterThan(0);
    expect(m.bottom.length).toBeGreaterThan(0);
  });
  it("draws cube 12 with a center drop and a side line", () => {
    const m = buildSymbolModel(12, { rotation: 0, flipped: false }, false);
    expect(m.drop?.cx).toBe(50);
    expect(m.drop?.cy).toBe(50);
    expect(m.drop?.sideLine).toBe("M 50 50 L 100 50");
  });
  it("places side centres on the matching SVG edges", () => {
    const five = buildSymbolModel(5, { rotation: 0, flipped: false }, false);
    expect(five.top[0].d).toContain("50 100");
    expect(five.top[0].d).toContain("0 50");
    const seven = buildSymbolModel(7, { rotation: 0, flipped: false }, false);
    expect(seven.top[0].d).toContain("0 50");
    expect(seven.tunnels[0].d).toContain("100 50");
  });
  it("makes an SVG path from local points", () => {
    expect(channelPathToSvg([{ x: 0, y: 0.5, z: 0 }, { x: 1, y: 0.5, z: 0 }], 100)).toBe("M 0 50 L 100 50");
  });
});
