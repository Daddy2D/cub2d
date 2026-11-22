import type { CubeTypeId, Rotation, Side } from "../../shared/schema";
import { getCube } from "./catalog";
import type { ChannelSpec, Mat3, Orientation, Vec3 } from "./types";

const matrix = (values: number[]): Mat3 => values as unknown as Mat3;

const multiply = (a: Mat3, b: Mat3): Mat3 =>
  matrix([
    a[0] * b[0] + a[1] * b[3] + a[2] * b[6],
    a[0] * b[1] + a[1] * b[4] + a[2] * b[7],
    a[0] * b[2] + a[1] * b[5] + a[2] * b[8],
    a[3] * b[0] + a[4] * b[3] + a[5] * b[6],
    a[3] * b[1] + a[4] * b[4] + a[5] * b[7],
    a[3] * b[2] + a[4] * b[5] + a[5] * b[8],
    a[6] * b[0] + a[7] * b[3] + a[8] * b[6],
    a[6] * b[1] + a[7] * b[4] + a[8] * b[7],
    a[6] * b[2] + a[7] * b[5] + a[8] * b[8],
  ]);

const FLIP_X: Mat3 = matrix([1, 0, 0, 0, -1, 0, 0, 0, -1]);

const rotationMatrix = (rotation: Rotation): Mat3 => {
  const radians = (rotation * Math.PI) / 180;
  const c = Math.round(Math.cos(radians) * 1e12) / 1e12;
  const s = Math.round(Math.sin(radians) * 1e12) / 1e12;
  return matrix([c, s, 0, -s, c, 0, 0, 0, 1]);
};

export function matrixFor(orientation: Orientation): Mat3 {
  const rotated = rotationMatrix(orientation.rotation);
  return orientation.flipped ? multiply(rotated, FLIP_X) : rotated;
}

export function orientations(): Orientation[] {
  const result: Orientation[] = [];
  for (const rotation of [0, 90, 180, 270] as Rotation[]) {
    result.push({ rotation, flipped: false });
    result.push({ rotation, flipped: true });
  }
  return result;
}

const SIDE_VECTORS: Record<Side, Vec3> = {
  N: { x: 0, y: 1, z: 0 },
  E: { x: 1, y: 0, z: 0 },
  S: { x: 0, y: -1, z: 0 },
  W: { x: -1, y: 0, z: 0 },
};

const applyMatrix = (m: Mat3, v: Vec3): Vec3 => ({
  x: m[0] * v.x + m[1] * v.y + m[2] * v.z,
  y: m[3] * v.x + m[4] * v.y + m[5] * v.z,
  z: m[6] * v.x + m[7] * v.y + m[8] * v.z,
});

const toSide = (v: Vec3): Side => {
  const x = Math.round(v.x);
  const y = Math.round(v.y);
  if (x === 1) return "E";
  if (x === -1) return "W";
  if (y === 1) return "N";
  return "S";
};

export function transformSide(orientation: Orientation, side: Side): Side {
  return toSide(applyMatrix(matrixFor(orientation), SIDE_VECTORS[side]));
}

const OPPOSITE: Record<Side, Side> = { N: "S", S: "N", E: "W", W: "E" };

export const oppositeSide = (side: Side): Side => OPPOSITE[side];

/**
 * Cubes 11/12 always release the ball into their drop. Start opposite that
 * outlet so the ball crosses the cube and leaves on the tunnel side.
 */
export function startSideFor(orientation: Orientation): Side {
  return oppositeSide(transformSide(orientation, "E"));
}

export function transformPoint(orientation: Orientation, p: Vec3): Vec3 {
  const center = { x: 0.5, y: 0.5, z: 0.5 };
  const shifted = { x: p.x - center.x, y: p.y - center.y, z: p.z - center.z };
  const rotated = applyMatrix(matrixFor(orientation), shifted);
  return {
    x: rotated.x + center.x,
    y: rotated.y + center.y,
    z: rotated.z + center.z,
  };
}

const transformChannel = (
  channel: ChannelSpec,
  orientation: Orientation,
  surface?: "top" | "bottom",
): ChannelSpec => ({
  ...channel,
  surface: surface ?? channel.surface,
  ports: channel.ports.map((p) => ({
    side: transformSide(orientation, p.side),
    surface: surface ?? p.surface,
  })),
  path: channel.path.map((p) => transformPoint(orientation, p)),
});

export const orientChannel = (channel: ChannelSpec, orientation: Orientation): ChannelSpec =>
  transformChannel(channel, orientation);

export function effectiveGrooves(
  type: CubeTypeId,
  orientation: Orientation,
): { top: ChannelSpec[]; bottom: ChannelSpec[] } {
  const spec = getCube(type);
  const topSource = orientation.flipped ? spec.bottomGrooves : spec.topGrooves;
  const bottomSource = orientation.flipped ? spec.topGrooves : spec.bottomGrooves;
  return {
    top: topSource.map((channel) => transformChannel(channel, orientation, "top")),
    bottom: bottomSource.map((channel) => transformChannel(channel, orientation, "bottom")),
  };
}
