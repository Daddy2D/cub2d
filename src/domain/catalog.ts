import type { CubeTypeId, Side } from "../../shared/schema";
import type { ChannelSpec, CubeSpec, PortSpec, Vec3 } from "./types";

const point = (x: number, y: number, z: number): Vec3 => ({ x, y, z });

const sidePoint = (side: Side, z: number): Vec3 => {
  switch (side) {
    case "N":
      return point(0.5, 1, z);
    case "E":
      return point(1, 0.5, z);
    case "S":
      return point(0.5, 0, z);
    case "W":
      return point(0, 0.5, z);
  }
};

const port = (side: Side, surface: PortSpec["surface"]): PortSpec => ({ side, surface });

/** Midpoint of the quarter arc that bows toward the cube centre. */
const arcMid = (from: Side, to: Side, z: number): Vec3 => {
  const a = sidePoint(from, z);
  const b = sidePoint(to, z);
  const cornerX = from === "E" || to === "E" ? 1 : 0;
  const cornerY = from === "S" || to === "S" ? 0 : 1;
  const dx = a.x - cornerX + (b.x - cornerX);
  const dy = a.y - cornerY + (b.y - cornerY);
  const length = Math.hypot(dx, dy) || 1;
  return point(cornerX + (dx / length) * 0.5, cornerY + (dy / length) * 0.5, z);
};

const straight = (
  id: string,
  kind: ChannelSpec["kind"],
  surface: ChannelSpec["surface"],
  z: number,
  a: Side,
  b: Side,
  sideA: PortSpec["surface"] = surface,
  sideB: PortSpec["surface"] = surface,
  exit?: ChannelSpec["exit"],
): ChannelSpec => ({
  id,
  kind,
  surface,
  shape: "straight",
  ports: [port(a, sideA), port(b, sideB)],
  path: [sidePoint(a, z), sidePoint(b, z)],
  direction: exit ? "forward" : "both",
  exit,
});

const curve = (
  id: string,
  kind: ChannelSpec["kind"],
  surface: ChannelSpec["surface"],
  z: number,
  from: Side,
  to: Side,
  shape: "curve-left" | "curve-right",
  exit?: ChannelSpec["exit"],
): ChannelSpec => {
  const a = sidePoint(from, z);
  const b = sidePoint(to, z);
  return {
    id,
    kind,
    surface,
    shape,
    ports: [port(from, surface), port(to, exit ? "bottom" : surface)],
    path: [a, arcMid(from, to, z), b],
    direction: exit ? "forward" : "both",
    exit,
  };
};

const descendingTunnel = (id: string, from: Side, to: Side, shape: "curve-left" | "curve-right"): ChannelSpec => {
  const a = sidePoint(from, 0.5);
  const b = sidePoint(to, 0);
  return {
    id,
    kind: "tunnel",
    surface: "mid",
    shape,
    ports: [port(from, "mid"), port(to, "bottom")],
    path: [a, arcMid(from, to, 0.25), b],
    direction: "forward",
    exit: { side: to, levelDelta: -1, target: "groove" },
  };
};

const arm = (side: Side): ChannelSpec => ({
  id: `arm-${side}`,
  kind: "groove",
  surface: "top",
  shape: "cross-arm",
  ports: [port(side, "top")],
  path: [sidePoint(side, 1), point(0.5, 0.5, 1)],
  direction: "both",
});

const drop = (kind: "sharp" | "smooth"): ChannelSpec => {
  const side: Side = "E";
  return {
    id: "drop",
    kind: "drop",
    surface: "top",
    shape: "drop",
    ports: [port(side, kind === "sharp" ? "mid" : "bottom")],
    path:
      kind === "sharp"
        ? [point(0.5, 0.5, 1), point(0.5, 0.5, 0.5), sidePoint("E", 0.5)]
        : [point(0.5, 0.5, 1), point(0.5, 0.5, 0), sidePoint("E", 0)],
    direction: "forward",
    exit: { side, levelDelta: kind === "sharp" ? 0 : -1, target: kind === "sharp" ? "tunnel" : "groove" },
  };
};

const cube = (spec: CubeSpec): CubeSpec => spec;

export const CUBES: Record<CubeTypeId, CubeSpec> = {
  1: cube({
    type: 1,
    symbol: "U",
    name: "Пустой, опора",
    topGrooves: [],
    bottomGrooves: [],
    tunnels: [],
    drop: null,
    maxTouches: 0,
  }),
  2: cube({
    type: 2,
    symbol: "2",
    name: "Прямой жёлоб + прямой туннель",
    topGrooves: [straight("top", "groove", "top", 1, "W", "E")],
    bottomGrooves: [],
    tunnels: [straight("tunnel", "tunnel", "mid", 0.5, "W", "E")],
    drop: null,
    maxTouches: 2,
  }),
  3: cube({
    type: 3,
    symbol: "3",
    name: "Два прямых жёлоба + туннель",
    topGrooves: [straight("top", "groove", "top", 1, "W", "E")],
    bottomGrooves: [straight("bottom", "groove", "bottom", 0, "N", "S")],
    tunnels: [straight("tunnel", "tunnel", "mid", 0.5, "W", "E")],
    drop: null,
    maxTouches: 3,
  }),
  4: cube({
    type: 4,
    symbol: "4",
    name: "Перекрёстные жёлоба + туннель",
    topGrooves: [
      straight("top-we", "groove", "top", 1, "W", "E"),
      straight("top-ns", "groove", "top", 1, "N", "S"),
    ],
    bottomGrooves: [],
    tunnels: [straight("tunnel", "tunnel", "mid", 0.5, "W", "E")],
    drop: null,
    maxTouches: 3,
  }),
  5: cube({
    type: 5,
    symbol: "5",
    name: "Поворотный жёлоб влево + туннель",
    topGrooves: [curve("top", "groove", "top", 1, "S", "W", "curve-left")],
    bottomGrooves: [],
    tunnels: [straight("tunnel", "tunnel", "mid", 0.5, "S", "N")],
    drop: null,
    maxTouches: 2,
  }),
  6: cube({
    type: 6,
    symbol: "6",
    name: "Поворотный жёлоб вправо + туннель",
    topGrooves: [curve("top", "groove", "top", 1, "S", "E", "curve-right")],
    bottomGrooves: [],
    tunnels: [straight("tunnel", "tunnel", "mid", 0.5, "S", "N")],
    drop: null,
    maxTouches: 2,
  }),
  7: cube({
    type: 7,
    symbol: "7",
    name: "Жёлоб влево + поворотный туннель вправо",
    topGrooves: [curve("top", "groove", "top", 1, "S", "W", "curve-left")],
    bottomGrooves: [],
    tunnels: [descendingTunnel("tunnel", "S", "E", "curve-right")],
    drop: null,
    maxTouches: 2,
  }),
  8: cube({
    type: 8,
    symbol: "8",
    name: "Жёлоб вправо + поворотный туннель влево",
    topGrooves: [curve("top", "groove", "top", 1, "S", "E", "curve-right")],
    bottomGrooves: [],
    tunnels: [descendingTunnel("tunnel", "S", "W", "curve-left")],
    drop: null,
    maxTouches: 2,
  }),
  9: cube({
    type: 9,
    symbol: "9",
    name: "Прямой жёлоб + поворотный туннель вправо",
    topGrooves: [straight("top", "groove", "top", 1, "S", "N")],
    bottomGrooves: [],
    tunnels: [descendingTunnel("tunnel", "S", "E", "curve-right")],
    drop: null,
    maxTouches: 2,
  }),
  10: cube({
    type: 10,
    symbol: "10",
    name: "Прямой жёлоб + поворотный туннель влево",
    topGrooves: [straight("top", "groove", "top", 1, "S", "N")],
    bottomGrooves: [],
    tunnels: [descendingTunnel("tunnel", "S", "W", "curve-left")],
    drop: null,
    maxTouches: 2,
  }),
  11: cube({
    type: 11,
    symbol: "11",
    name: "Перекрёстные жёлоба + резкий сброс",
    topGrooves: [arm("N"), arm("E"), arm("S"), arm("W")],
    bottomGrooves: [],
    tunnels: [],
    drop: drop("sharp"),
    maxTouches: 2,
  }),
  12: cube({
    type: 12,
    symbol: "12",
    name: "Перекрёстные жёлоба + плавный сброс",
    topGrooves: [arm("N"), arm("E"), arm("S"), arm("W")],
    bottomGrooves: [],
    tunnels: [],
    drop: drop("smooth"),
    maxTouches: 2,
  }),
  MK: cube({
    type: "MK",
    symbol: "MK",
    name: "Коллектор/финиш",
    topGrooves: [],
    bottomGrooves: [],
    tunnels: [],
    drop: null,
    maxTouches: 0,
  }),
};

export function getCube(type: CubeTypeId): CubeSpec {
  return CUBES[type];
}
