import type { Vec3 } from "../domain/types";

export interface BallProps {
  point: Vec3;
  cell: number;
}

export function Ball({ point, cell }: BallProps) {
  return (
    <g data-ball="true">
      <circle cx={point.x * cell} cy={-point.y * cell} r={11} fill="#c0392b" stroke="#7e1f16" strokeWidth={2} />
      <circle cx={point.x * cell - 3} cy={-point.y * cell - 3} r={3} fill="#fff" opacity={0.6} />
    </g>
  );
}
