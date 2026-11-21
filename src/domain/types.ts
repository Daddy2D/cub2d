import type { CubeTypeId, Rotation, Side } from "../../shared/schema";

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface Orientation {
  rotation: Rotation;
  flipped: boolean;
}

export type Mat3 = readonly [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
];

export interface ChannelSpec {
  id: string;
  kind: "groove" | "tunnel" | "drop";
  surface: "top" | "bottom" | "mid";
  shape: "straight" | "curve-left" | "curve-right" | "cross-arm" | "drop";
  ports: PortSpec[];
  path: Vec3[];
  direction: "both" | "forward";
  exit?: DropExit;
}

export interface PortSpec {
  side: Side;
  surface: "top" | "bottom" | "mid";
}

export interface DropExit {
  side: Side;
  levelDelta: 0 | -1;
  target: "tunnel" | "groove";
}

export interface CubeSpec {
  type: CubeTypeId;
  symbol: string;
  name: string;
  topGrooves: ChannelSpec[];
  bottomGrooves: ChannelSpec[];
  tunnels: ChannelSpec[];
  drop: ChannelSpec | null;
  maxTouches: number;
}
