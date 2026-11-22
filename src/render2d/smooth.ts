import type { Vec3 } from "../domain/types";

const fmt = (value: number): string => String(Math.round(value * 100) / 100);

/**
 * Control point for a quarter-arc channel: the intersection of the tangents at
 * both ends. Of the two rectangle corners, the one nearer the arc midpoint is
 * the outer corner and keeps the join tangent perpendicular to the cell edge.
 */
export function quadControl(start: Vec3, mid: Vec3, end: Vec3): Vec3 {
  const a = { x: start.x, y: end.y };
  const b = { x: end.x, y: start.y };
  const distance = (p: { x: number; y: number }): number =>
    Math.hypot(p.x - mid.x, p.y - mid.y);
  const corner = distance(a) <= distance(b) ? a : b;
  return { x: corner.x, y: corner.y, z: (start.z + end.z) / 2 };
}

export function smoothPath(points: Vec3[], cell: number): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${fmt(points[0].x * cell)} ${fmt(points[0].y * cell)}`;
  if (points.length === 2) {
    return `M ${fmt(points[0].x * cell)} ${fmt(points[0].y * cell)} L ${fmt(points[1].x * cell)} ${fmt(points[1].y * cell)}`;
  }

  let d = `M ${fmt(points[0].x * cell)} ${fmt(points[0].y * cell)}`;
  if (points.length === 3) {
    const end = points[2];
    const control = quadControl(points[0], points[1], end);
    d += ` Q ${fmt(control.x * cell)} ${fmt(control.y * cell)} ${fmt(end.x * cell)} ${fmt(end.y * cell)}`;
    return d;
  }

  for (let index = 0; index < points.length - 1; index += 1) {
    const p0 = points[Math.max(0, index - 1)];
    const p1 = points[index];
    const p2 = points[index + 1];
    const p3 = points[Math.min(points.length - 1, index + 2)];
    const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
    const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
    d += ` C ${fmt(c1.x * cell)} ${fmt(c1.y * cell)} ${fmt(c2.x * cell)} ${fmt(c2.y * cell)} ${fmt(p2.x * cell)} ${fmt(p2.y * cell)}`;
  }
  return d;
}

export function roundedRoute(points: Vec3[], cell: number, radius: number): string {
  if (points.length === 0) return "";
  if (points.length < 3) return smoothPath(points, cell);

  const px = (p: Vec3) => ({ x: p.x * cell, y: p.y * cell });
  const first = px(points[0]);
  let d = `M ${fmt(first.x)} ${fmt(first.y)}`;

  for (let index = 1; index < points.length - 1; index += 1) {
    const previous = px(points[index - 1]);
    const current = px(points[index]);
    const next = px(points[index + 1]);
    const inLength = Math.hypot(current.x - previous.x, current.y - previous.y);
    const outLength = Math.hypot(next.x - current.x, next.y - current.y);
    const r = Math.min(radius, inLength / 2, outLength / 2);
    const inUnit = {
      x: (current.x - previous.x) / (inLength || 1),
      y: (current.y - previous.y) / (inLength || 1),
    };
    const outUnit = {
      x: (next.x - current.x) / (outLength || 1),
      y: (next.y - current.y) / (outLength || 1),
    };
    const before = { x: current.x - inUnit.x * r, y: current.y - inUnit.y * r };
    const after = { x: current.x + outUnit.x * r, y: current.y + outUnit.y * r };
    d += ` L ${fmt(before.x)} ${fmt(before.y)} Q ${fmt(current.x)} ${fmt(current.y)} ${fmt(after.x)} ${fmt(after.y)}`;
  }

  const last = px(points[points.length - 1]);
  d += ` L ${fmt(last.x)} ${fmt(last.y)}`;
  return d;
}
