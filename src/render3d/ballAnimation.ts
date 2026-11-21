import type * as THREE from "three";
import type { RouteResult } from "../domain/solver";
import type { Vec3 } from "../domain/types";

export interface BallPath {
  points: Vec3[];
  duration: number;
  segmentKinds: string[];
}

const distance = (a: Vec3, b: Vec3): number =>
  Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

const same = (a: Vec3, b: Vec3): boolean => distance(a, b) < 1e-9;

export function buildBallPath(route: RouteResult): BallPath {
  const points: Vec3[] = [];
  const segmentKinds: string[] = [];
  let duration = 0;
  const speed = 1.5;

  for (const segment of route.segments) {
    segmentKinds.push(segment.kind);
    let length = 0;
    for (let index = 0; index < segment.path.length; index += 1) {
      const point = segment.path[index];
      const previous = points[points.length - 1];
      if (!previous || !same(previous, point)) {
        points.push({ ...point });
        if (previous) length += distance(previous, point);
      }
    }
    duration += (length / speed) * (segment.kind === "drop" ? 1.5 : 1);
  }

  if (points.length === 0 && route.path.length > 0) {
    points.push(...route.path.map((p) => ({ ...p })));
    duration = Math.max(0.1, points.length / speed);
  }

  return { points, duration, segmentKinds };
}

const cumulative = (points: Vec3[]): number[] => {
  const result = [0];
  for (let index = 1; index < points.length; index += 1) {
    result.push(result[index - 1] + distance(points[index - 1], points[index]));
  }
  return result;
};

export function positionAt(path: BallPath, t: number): Vec3 {
  if (path.points.length === 0) return { x: 0, y: 0, z: 0 };
  if (path.points.length === 1) return { ...path.points[0] };
  const clamped = Math.min(1, Math.max(0, t));
  if (clamped === 1) return { ...path.points[path.points.length - 1] };
  const lengths = cumulative(path.points);
  const total = lengths[lengths.length - 1];
  if (total === 0) return { ...path.points[0] };
  const target = clamped * total;
  for (let index = 1; index < lengths.length; index += 1) {
    if (target <= lengths[index]) {
      const span = lengths[index] - lengths[index - 1];
      const local = span === 0 ? 0 : (target - lengths[index - 1]) / span;
      const a = path.points[index - 1];
      const b = path.points[index];
      return {
        x: a.x + (b.x - a.x) * local,
        y: a.y + (b.y - a.y) * local,
        z: a.z + (b.z - a.z) * local,
      };
    }
  }
  return { ...path.points[path.points.length - 1] };
}

export class BallAnimator {
  constructor(
    private mesh: THREE.Mesh,
    private path: BallPath,
  ) {}

  setTime(t: number): void {
    const point = positionAt(this.path, t);
    this.mesh.position.set(point.x, point.z + 0.18, -point.y);
  }

  dispose(): void {
    // The scene owns the mesh and its geometry.
  }
}
