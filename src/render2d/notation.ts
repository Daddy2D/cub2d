import type { CubeTypeId } from "../../shared/schema";
import { getCube } from "../domain/catalog";
import { effectiveGrooves, orientChannel } from "../domain/orientation";
import type { Orientation, Vec3 } from "../domain/types";
import { smoothPath } from "./smooth";

export interface DrawChannel {
  d: string;
  kind: "groove" | "tunnel" | "cover";
  dashed: boolean;
}

export interface DrawDrop {
  cx: number;
  cy: number;
  sideLine?: string;
}

export interface SymbolModel {
  type: CubeTypeId;
  symbol: string;
  top: DrawChannel[];
  bottom: DrawChannel[];
  tunnels: DrawChannel[];
  drop: DrawDrop | null;
}

const format = (value: number): string => {
  const rounded = Math.round(value * 10000) / 10000;
  return String(rounded);
};

export function channelPathToSvg(points: Vec3[], cell: number): string {
  if (points.length === 0) return "";
  return points
    .map((p, index) => `${index === 0 ? "M" : "L"} ${format(p.x * cell)} ${format(p.y * cell)}`)
    .join(" ");
}

export function buildSymbolModel(
  type: CubeTypeId,
  orientation: Orientation,
  covered: boolean,
): SymbolModel {
  const spec = getCube(type);
  const grooves = effectiveGrooves(type, orientation);

  // Model coordinates are y-up (N = 1), while SVG is y-down. Flip each
  // channel so grooves/tunnels sit on the same side as the grid and route.
  const toScreen = (points: Vec3[]): Vec3[] =>
    points.map((point) => ({ ...point, y: 1 - point.y }));

  const top: DrawChannel[] = grooves.top.map((channel) => ({
    d: smoothPath(toScreen(channel.path), 100),
    kind: covered ? "cover" : "groove",
    dashed: false,
  }));

  const bottom: DrawChannel[] = grooves.bottom
    .filter(() => covered)
    .map((channel) => ({
      d: smoothPath(toScreen(channel.path), 100),
      kind: "cover",
      dashed: false,
    }));

  const tunnels: DrawChannel[] = spec.tunnels.map((tunnel) => {
    const oriented = orientChannel(tunnel, orientation);
    return {
      d: smoothPath(toScreen(oriented.path), 100),
      kind: "tunnel",
      dashed: true,
    };
  });

  let drop: DrawDrop | null = null;
  if (spec.drop) {
    const oriented = orientChannel(spec.drop, orientation);
    const end = toScreen([oriented.path[oriented.path.length - 1]])[0];
    drop = {
      cx: 50,
      cy: 50,
      sideLine: `M 50 50 L ${format(end.x * 100)} ${format(end.y * 100)}`,
    };
  }

  return {
    type,
    symbol: spec.symbol,
    top,
    bottom,
    tunnels,
    drop,
  };
}

