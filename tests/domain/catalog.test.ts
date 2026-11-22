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
  it("5/6 turn from south and keep a straight south–north tunnel", () => {
    for (const [type, side] of [[5, "W"], [6, "E"]] as const) {
      expect(getCube(type).topGrooves[0].ports.map((p) => p.side).sort()).toEqual([side, "S"].sort());
      expect(getCube(type).tunnels[0].ports.map((p) => p.side).sort()).toEqual(["N", "S"]);
    }
  });
  it("7/8 turn from south and their tunnels descend south to east/west", () => {
    expect(getCube(7).topGrooves[0].ports.map((p) => p.side).sort()).toEqual(["S", "W"]);
    expect(getCube(7).tunnels[0].ports.map((p) => p.side)).toEqual(["S", "E"]);
    expect(getCube(7).tunnels[0].exit).toEqual({ side: "E", levelDelta: -1, target: "groove" });
    expect(getCube(8).topGrooves[0].ports.map((p) => p.side).sort()).toEqual(["E", "S"]);
    expect(getCube(8).tunnels[0].ports.map((p) => p.side)).toEqual(["S", "W"]);
    expect(getCube(8).tunnels[0].exit).toEqual({ side: "W", levelDelta: -1, target: "groove" });
  });
  it("9/10 run straight south–north and their tunnels descend to east/west", () => {
    for (const [type, side] of [[9, "E"], [10, "W"]] as const) {
      expect(getCube(type).topGrooves[0].ports.map((p) => p.side).sort()).toEqual(["N", "S"]);
      expect(getCube(type).tunnels[0].ports.map((p) => p.side)).toEqual(["S", side]);
      expect(getCube(type).tunnels[0].exit).toEqual({ side, levelDelta: -1, target: "groove" });
    }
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
