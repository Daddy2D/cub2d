import type { Cell, Project } from "../../shared/schema";
import type { RouteResult } from "../domain/solver";
import { CubeSymbol } from "./CubeSymbol";

const CELL = 100;

export interface LevelCanvasProps {
  project: Project;
  level: number;
  route: RouteResult;
  selectedId?: string | null;
  showUpper?: boolean;
  onCellClick: (cell: Cell) => void;
}

const cellTransform = (col: number, row: number): string =>
  `translate(${(col - 1) * CELL} ${(row - 1) * CELL})`;

export function LevelCanvas({
  project,
  level,
  route,
  selectedId = null,
  showUpper = false,
  onCellClick,
}: LevelCanvasProps) {
  const width = project.grid.cols * CELL;
  const height = project.grid.rows * CELL;
  const atLevel = project.placements.filter((p) => p.cell.level === level);
  const below = project.placements.filter((p) => p.cell.level < level);
  const above = project.placements.filter((p) => p.cell.level > level);

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width="100%"
      height="100%"
      role="group"
      aria-label={`Уровень ${level}`}
      data-level={level}
    >
      <defs>
        <pattern id="hatch" patternUnits="userSpaceOnUse" width={6} height={6}>
          <path d="M 0 6 L 6 0" stroke="#9fc3e8" strokeWidth={1.2} />
        </pattern>
        <marker id="route-arrow" markerWidth={8} markerHeight={8} refX={6} refY={3} orient="auto">
          <path d="M 0 0 L 8 3 L 0 6 z" fill="#c0392b" />
        </marker>
      </defs>

      {below.map((placement) => (
        <rect
          key={`shadow-${placement.id}`}
          data-shadow={placement.id}
          x={(placement.cell.col - 1) * CELL + 2}
          y={(placement.cell.row - 1) * CELL + 2}
          width={CELL - 4}
          height={CELL - 4}
          fill="#e6e6e6"
          stroke="#d0d0d0"
          strokeWidth={1}
        />
      ))}

      {showUpper
        ? above.map((placement) => (
            <rect
              key={`upper-${placement.id}`}
              data-upper={placement.id}
              x={(placement.cell.col - 1) * CELL + 3}
              y={(placement.cell.row - 1) * CELL + 3}
              width={CELL - 6}
              height={CELL - 6}
              fill="none"
              stroke="#b8b8b8"
              strokeWidth={1}
              strokeDasharray="3 3"
            />
          ))
        : null}

      {atLevel.map((placement) => {
        const covered = project.placements.some(
          (candidate) =>
            candidate.cell.col === placement.cell.col &&
            candidate.cell.row === placement.cell.row &&
            candidate.cell.level === placement.cell.level + 1,
        );
        return (
          <g
            key={placement.id}
            transform={cellTransform(placement.cell.col, placement.cell.row)}
            onClick={() => onCellClick(placement.cell)}
          >
            <CubeSymbol
              type={placement.type}
              orientation={{ rotation: placement.rotation, flipped: placement.flipped }}
              covered={covered}
              selected={placement.id === selectedId}
            />
          </g>
        );
      })}

      {route.segments.map((segment, index) => {
        const points = segment.path.filter(
          (p) => p.z >= level - 1.01 && p.z <= level + 0.01,
        );
        if (points.length < 2) return null;
        const value = points.map((p) => `${p.x * CELL},${-p.y * CELL}`).join(" ");
        return (
          <polyline
            key={`route-${index}`}
            data-route={segment.kind}
            points={value}
            fill="none"
            stroke="#c0392b"
            strokeWidth={3}
            strokeDasharray={segment.kind === "tunnel" || segment.kind === "drop" ? "6 4" : undefined}
            strokeLinecap="round"
            strokeLinejoin="round"
            markerEnd={segment.kind === "tunnel" || segment.kind === "drop" ? "url(#route-arrow)" : undefined}
          />
        );
      })}

      {project.start ? (() => {
        const startPlacement = project.placements.find((p) => p.id === project.start?.placementId);
        if (!startPlacement || startPlacement.cell.level !== level) return null;
        const cx = (startPlacement.cell.col - 1) * CELL;
        const cy = (startPlacement.cell.row - 1) * CELL;
        const point =
          project.start.side === "W"
            ? { x: cx + 8, y: cy + 50 }
            : project.start.side === "E"
              ? { x: cx + 92, y: cy + 50 }
              : project.start.side === "N"
                ? { x: cx + 50, y: cy + 8 }
                : { x: cx + 50, y: cy + 92 };
        const center = { x: cx + 50, y: cy + 50 };
        return (
          <g data-start="true">
            <line x1={point.x} y1={point.y} x2={center.x} y2={center.y} stroke="#c0392b" strokeWidth={4} />
            <circle cx={point.x} cy={point.y} r={7} fill="#c0392b" />
          </g>
        );
      })() : null}

      {route.finish?.cell && route.finish.cell.level === level ? (
        <g data-finish={route.finish.kind}>
          <circle
            cx={(route.finish.cell.col - 1) * CELL + 50}
            cy={(route.finish.cell.row - 1) * CELL + 50}
            r={12}
            fill="none"
            stroke="#2e7d32"
            strokeWidth={4}
          />
        </g>
      ) : null}

      {Array.from({ length: project.grid.rows }, (_, rowIndex) =>
        Array.from({ length: project.grid.cols }, (_, colIndex) => {
          const col = colIndex + 1;
          const row = rowIndex + 1;
          return (
            <rect
              key={`hit-${col}-${row}`}
              data-cell={`${col}-${row}`}
              x={(col - 1) * CELL}
              y={(row - 1) * CELL}
              width={CELL}
              height={CELL}
              fill="transparent"
              stroke="#c9d6e4"
              strokeWidth={1}
              role="button"
              tabIndex={0}
              aria-label={`Уровень ${level}, ${String.fromCharCode(64 + row)}${col}`}
              onClick={() => onCellClick({ col, row, level })}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") onCellClick({ col, row, level });
              }}
            />
          );
        }),
      )}
    </svg>
  );
}
