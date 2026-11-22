import type { CubeTypeId, Side } from "../../shared/schema";
import { getCube } from "../domain/catalog";
import { effectiveGrooves, orientChannel } from "../domain/orientation";
import type { Orientation, Vec3 } from "../domain/types";

export interface IsoFace {
  d: string;
  tone: "top" | "left" | "right";
}

export interface IsoChannel {
  d: string;
  kind: "groove" | "tunnel" | "drop" | "cover";
}

export interface IsoModel {
  type: CubeTypeId;
  symbol: string;
  faces: IsoFace[];
  channels: IsoChannel[];
  drop: { cx: number; cy: number } | null;
}

const project = (p: Vec3): { x: number; y: number } => ({
  x: 50 + (p.x - p.y) * 32,
  y: 62 + (p.x + p.y) * 16 - p.z * 34,
});

const poly = (points: Vec3[]): string =>
  points
    .map((point, index) => {
      const p = project(point);
      return `${index === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
    })
    .join(" ") + " Z";

const line = (points: Vec3[]): string =>
  points
    .map((point, index) => {
      const p = project(point);
      return `${index === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
    })
    .join(" ");

const sidePoint = (side: Side, z: number): Vec3 => {
  switch (side) {
    case "N":
      return { x: 0.5, y: 1, z };
    case "E":
      return { x: 1, y: 0.5, z };
    case "S":
      return { x: 0.5, y: 0, z };
    case "W":
      return { x: 0, y: 0.5, z };
  }
};

export function buildIsoModel(type: CubeTypeId, orientation: Orientation): IsoModel {
  const spec = getCube(type);
  const grooves = effectiveGrooves(type, orientation);

  const top: Vec3[] = [
    { x: 0, y: 0, z: 1 },
    { x: 1, y: 0, z: 1 },
    { x: 1, y: 1, z: 1 },
    { x: 0, y: 1, z: 1 },
  ];
  const faces: IsoFace[] = [
    { d: poly(top), tone: "top" },
    {
      d: poly([
        { x: 0, y: 1, z: 1 },
        { x: 1, y: 1, z: 1 },
        { x: 1, y: 1, z: 0 },
        { x: 0, y: 1, z: 0 },
      ]),
      tone: "left",
    },
    {
      d: poly([
        { x: 1, y: 1, z: 1 },
        { x: 1, y: 0, z: 1 },
        { x: 1, y: 0, z: 0 },
        { x: 1, y: 1, z: 0 },
      ]),
      tone: "right",
    },
  ];

  const channels: IsoChannel[] = [];
  for (const groove of grooves.top) {
    channels.push({ d: line(groove.path), kind: "groove" });
  }
  for (const groove of grooves.bottom) {
    channels.push({ d: line(groove.path), kind: "cover" });
  }
  for (const tunnel of spec.tunnels) {
    const oriented = orientChannel(tunnel, orientation);
    for (const port of oriented.ports) {
      const p = project(sidePoint(port.side, port.surface === "bottom" ? 0 : 0.5));
      channels.push({
        d: `M ${p.x - 4} ${p.y} A 4 4 0 1 0 ${p.x + 4} ${p.y} A 4 4 0 1 0 ${p.x - 4} ${p.y} Z`,
        kind: "tunnel",
      });
    }
  }

  let drop: { cx: number; cy: number } | null = null;
  if (spec.drop) {
    const p = project({ x: 0.5, y: 0.5, z: 1 });
    drop = { cx: p.x, cy: p.y };
  }

  return {
    type,
    symbol: spec.symbol,
    faces,
    channels,
    drop,
  };
}
