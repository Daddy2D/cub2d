import { describe, it, expect } from "vitest";
import { buildIsoModel } from "../../src/render2d/iso";

const orientation = { rotation: 0 as const, flipped: false };

describe("isometric cube model", () => {
  it("draws three visible faces and the cube number", () => {
    const m = buildIsoModel(2, orientation);
    expect(m.faces).toHaveLength(3);
    expect(m.symbol).toBe("2");
    expect(m.channels.some((c) => c.kind === "groove")).toBe(true);
    expect(m.channels.some((c) => c.kind === "tunnel")).toBe(true);
  });
  it("uses U for the support cube and MK for the collector", () => {
    expect(buildIsoModel(1, orientation).symbol).toBe("U");
    expect(buildIsoModel("MK", orientation).symbol).toBe("MK");
  });
  it("separates the straight and descending tunnels", () => {
    const straight = buildIsoModel(2, orientation).channels.find((c) => c.kind === "tunnel");
    const descending = buildIsoModel(9, orientation).channels.find((c) => c.kind === "tunnel");
    expect(straight).toBeTruthy();
    expect(descending).toBeTruthy();
    expect(straight!.d).not.toBe(descending!.d);
  });
  it("marks the hidden bottom groove of cube 3", () => {
    const m = buildIsoModel(3, orientation);
    expect(m.channels.filter((c) => c.kind === "cover")).toHaveLength(1);
  });
  it("draws both cross grooves of cube 4", () => {
    const m = buildIsoModel(4, orientation);
    expect(m.channels.filter((c) => c.kind === "groove")).toHaveLength(2);
  });
  it("shows a smooth drop for 12 and hides a flipped drop", () => {
    expect(buildIsoModel(12, orientation).drop).toMatchObject({ smooth: true, hidden: false });
    expect(buildIsoModel(11, orientation).drop).toMatchObject({ smooth: false, hidden: false });
    expect(buildIsoModel(11, { rotation: 0, flipped: true }).drop).toMatchObject({ hidden: true });
  });
});
