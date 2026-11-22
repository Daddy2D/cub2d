import { describe, it, expect } from "vitest";
import { getCube } from "../../src/domain/catalog";

describe("cube catalog", () => {
  it("cube 2 has one straight W–E groove and one W–E tunnel", () => {
    expect(getCube(2).topGrooves[0].ports.map((p) => p.side).sort()).toEqual(["E", "W"]);
    expect(getCube(2).tunnels[0].ports.map((p) => p.side).sort()).toEqual(["E", "W"]);
  });
  it("cube 3 has a perpendicular bottom groove", () => {
    expect(getCube(3).bottomGrooves[0].ports.map((p) => p.side).sort()).toEqual(["N", "S"]);
  });
  it("cube 11 exits into a same-level tunnel on the east", () => {
    expect(getCube(11).drop?.exit).toEqual({ side: "E", levelDelta: 0, target: "tunnel" });
  });
  it("cube 12 exits into a lower groove on the east", () => {
    expect(getCube(12).drop?.exit).toEqual({ side: "E", levelDelta: -1, target: "groove" });
  });
  it("descending tunnels 7/9 turn north to west and 8/10 north to east", () => {
    for (const type of [7, 9] as const) {
      expect(getCube(type).tunnels[0].ports.map((p) => p.side)).toEqual(["N", "W"]);
      expect(getCube(type).tunnels[0].exit).toEqual({ side: "W", levelDelta: -1, target: "groove" });
    }
    for (const type of [8, 10] as const) {
      expect(getCube(type).tunnels[0].ports.map((p) => p.side)).toEqual(["N", "E"]);
      expect(getCube(type).tunnels[0].exit).toEqual({ side: "E", levelDelta: -1, target: "groove" });
    }
  });
  it("7 and 8 have mirrored curved grooves", () => {
    expect(getCube(7).topGrooves[0].ports.map((p) => p.side).sort()).toEqual(["E", "S"]);
    expect(getCube(8).topGrooves[0].ports.map((p) => p.side).sort()).toEqual(["S", "W"]);
  });
  it("cube 1 is U with zero touches and MK is a sink", () => {
    expect(getCube(1).symbol).toBe("U");
    expect(getCube(1).maxTouches).toBe(0);
    expect(getCube("MK").drop).toBeNull();
    expect(getCube("MK").maxTouches).toBe(0);
  });
  it("3 and 4 allow three touches", () => {
    expect(getCube(3).maxTouches).toBe(3);
    expect(getCube(4).maxTouches).toBe(3);
  });
});
