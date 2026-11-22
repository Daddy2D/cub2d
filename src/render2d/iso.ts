import type { CubeTypeId } from "../../shared/schema";
import { getCube } from "../domain/catalog";
import { effectiveGrooves, orientChannel } from "../domain/orientation";
import type { Orientation, Vec3 } from "../domain/types";
import { quadControl } from "./smooth";

export interface IsoFace {
  d: string;
  tone: "top" | "left" | "right";
}

export interface IsoChannel {
  d: string;
  kind: "groove" | "tunnel" | "drop" | "cover" | "hole";
}

export interface IsoModel {
  type: CubeTypeId;
  symbol: string;
  faces: IsoFace[];
  channels: IsoChannel[];
  drop: { cx: number; cy: number; hidden: boolean; smooth: boolean } | null;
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

const curve = (points: Vec3[]): string => {
  if (points.length < 3) return line(points);
  const start = project(points[0]);
  const control = project(quadControl(points[0], points[1], points[points.length - 1]));
  const end = project(points[points.length - 1]);
  return `M ${start.x.toFixed(1)} ${start.y.toFixed(1)} Q ${control.x.toFixed(1)} ${control.y.toFixed(1)} ${end.x.toFixed(1)} ${end.y.toFixed(1)}`;
};

const circle = (p: { x: number; y: number }, radius: number): string =>
  `M ${(p.x - radius).toFixed(1)} ${p.y.toFixed(1)} a ${radius} ${radius} 0 1 0 ${radius * 2} 0 a ${radius} ${radius} 0 1 0 ${-radius * 2} 0`;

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
    channels.push({ d: curve(groove.path), kind: "groove" });
  }
  for (const groove of grooves.bottom) {
    channels.push({ d: curve(groove.path), kind: "cover" });
  }
  for (const tunnel of spec.tunnels) {
    const oriented = orientChannel(tunnel, orientation);
    channels.push({ d: curve(oriented.path), kind: "tunnel" });
    for (const endpoint of [oriented.path[0], oriented.path[oriented.path.length - 1]]) {
      const visible = endpoint.x > 0.999 || endpoint.y > 0.999;
      if (visible) channels.push({ d: circle(project(endpoint), 3.6), kind: "hole" });
    }
  }

  let drop: IsoModel["drop"] = null;
  if (spec.drop) {
    const oriented = orientChannel(spec.drop, orientation);
    const p = project(oriented.path[0]);
    drop = {
      cx: p.x,
      cy: p.y,
      hidden: oriented.path[0].z < 0.5,
      smooth: oriented.path[oriented.path.length - 1].z < 0.25,
    };
  }

  return {
    type,
    symbol: spec.symbol,
    faces,
    channels,
    drop,
  };
}
