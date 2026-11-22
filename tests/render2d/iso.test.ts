import { describe, it, expect } from "vitest";
import { buildIsoModel } from "../../src/render2d/iso";

describe("isometric cube model", () => {
  it("draws three visible faces and the cube number", () => {
    const m = buildIsoModel(2, { rotation: 0, flipped: false });
    expect(m.faces).toHaveLength(3);
    expect(m.symbol).toBe("2");
    expect(m.channels.some((c) => c.kind === "groove")).toBe(true);
    expect(m.channels.some((c) => c.kind === "tunnel")).toBe(true);
  });
  it("uses U for the support cube and MK for the collector", () => {
    expect(buildIsoModel(1, { rotation: 0, flipped: false }).symbol).toBe("U");
    expect(buildIsoModel("MK", { rotation: 0, flipped: false }).symbol).toBe("MK");
  });
  it("shows a drop for 11 and 12", () => {
    expect(buildIsoModel(11, { rotation: 0, flipped: false }).drop).not.toBeNull();
    expect(buildIsoModel(12, { rotation: 0, flipped: false }).drop).not.toBeNull();
  });
});
