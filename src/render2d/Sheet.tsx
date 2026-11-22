import type { Cell, Project } from "../../shared/schema";
import { useMemo } from "react";
import { getCube } from "../domain/catalog";
import { startSideFor } from "../domain/orientation";
import { segmentLevel, type RouteResult } from "../domain/solver";
import { buildBallPath, positionAt } from "../render3d/ballAnimation";
import { Ball } from "./Ball";
import { CubeSymbol } from "./CubeSymbol";
import { smoothPath } from "./smooth";

const CELL = 100;
export const SHEET_BASE = 64;

export interface PlaybackView {
  t: number;
  level?: number;
}

export interface SheetProps {
  project: Project;
  level: number;
  route: RouteResult;
  selectedId?: string | null;
  active?: boolean;
  zoom: number;
  mode: "stacked" | "side";
  showLowerShadows?: boolean;
  playback?: PlaybackView;
  onCellClick: (cell: Cell) => void;
  onActivate?: () => void;
}

export function Sheet({
  project,
  level,
  route,
  selectedId = null,
  active = true,
  zoom,
  mode,
  showLowerShadows = false,
  playback,
  onCellClick,
  onActivate,
}: SheetProps) {
  const cols = project.grid.cols;
  const rows = project.grid.rows;
  const ballPath = useMemo(() => buildBallPath(route), [route]);
  const ballPoint =
    playback && ballPath.points.length > 0 && (playback.level === undefined || playback.level === level)
      ? positionAt(ballPath, playback.t)
      : null;
  const atLevel = project.placements.filter((p) => p.cell.level === level);
  const below = project.placements.filter((p) => p.cell.level < level);
  const activeIds = new Set(
    route.segments.flatMap((segment) => (segment.placementId ? [segment.placementId] : [])),
  );
  const margin = 18;
  const width = ((cols * CELL + margin * 2) / CELL) * SHEET_BASE * zoom;
  const height = ((rows * CELL + margin * 2) / CELL) * SHEET_BASE * zoom;

  return (
    <section
      className={`sheet-card ${active ? "active" : ""}`}
      data-sheet-level={level}
      data-mode={mode}
      onMouseDown={onActivate}
    >
      <header className="sheet-title">Уровень {level}</header>
      <svg
        viewBox={`${-margin} ${-margin} ${cols * CELL + margin * 2} ${rows * CELL + margin * 2}`}
        width={width}
        height={height}
        role="group"
        aria-label={`Лист уровня ${level}`}
      >
        <defs>
          <pattern id="hatch" patternUnits="userSpaceOnUse" width={6} height={6}>
            <path d="M 0 6 L 6 0" stroke="#9fc3e8" strokeWidth={1.2} />
          </pattern>
          <marker id={`sheet-arrow-${level}`} markerWidth={8} markerHeight={8} refX={6} refY={3} orient="auto">
            <path d="M 0 0 L 8 3 L 0 6 z" fill="#c0392b" />
          </marker>
        </defs>

        {Array.from({ length: rows + 1 }, (_, index) => (
          <line
            key={`h-${index}`}
            x1={0}
            y1={index * CELL}
            x2={cols * CELL}
            y2={index * CELL}
            stroke="#cfd8e3"
            strokeWidth={1}
          />
        ))}
        {Array.from({ length: cols + 1 }, (_, index) => (
          <line
            key={`v-${index}`}
            x1={index * CELL}
            y1={0}
            x2={index * CELL}
            y2={rows * CELL}
            stroke="#cfd8e3"
            strokeWidth={1}
          />
        ))}

        {showLowerShadows
          ? below.map((placement) => (
              <rect
                key={`shadow-${placement.id}`}
                data-shadow={placement.id}
                x={(placement.cell.col - 1) * CELL + 2}
                y={(placement.cell.row - 1) * CELL + 2}
                width={CELL - 4}
                height={CELL - 4}
                fill="#ececec"
                stroke="#d4d4d4"
              />
            ))
          : null}

        {atLevel.map((placement) => (
          <g
            key={placement.id}
            transform={`translate(${(placement.cell.col - 1) * CELL} ${(placement.cell.row - 1) * CELL})`}
            onClick={() => onCellClick(placement.cell)}
          >
            <CubeSymbol
              type={placement.type}
              orientation={{ rotation: placement.rotation, flipped: placement.flipped }}
              covered={
                !activeIds.has(placement.id) &&
                project.placements.some(
                  (candidate) =>
                    candidate.cell.col === placement.cell.col &&
                    candidate.cell.row === placement.cell.row &&
                    candidate.cell.level === placement.cell.level + 1,
                )
              }
              selected={placement.id === selectedId}
              showNumber={false}
            />
          </g>
        ))}

        {route.segments.map((segment, index) => {
          if (segmentLevel(segment, project) !== level) return null;
          if (!["tunnel", "drop", "descent", "surface"].includes(segment.kind)) return null;
          const screenPoints = segment.path.map((p) => ({ ...p, y: -p.y }));
          const d = smoothPath(screenPoints, CELL);
          const hidden = segment.kind === "tunnel" || segment.kind === "drop" || segment.kind === "descent";
          const start = segment.path[0];
          const end = segment.path[segment.path.length - 1];
          const descends = Boolean(start && end && start.z !== end.z);
          const arrow =
            segment.kind === "drop" ||
            segment.kind === "descent" ||
            segment.kind === "surface" ||
            (segment.kind === "tunnel" && descends);
          return (
            <path
              key={`route-${index}`}
              data-route={segment.kind}
              d={d}
              fill="none"
              stroke="#c0392b"
              strokeWidth={3}
              strokeDasharray={hidden ? "6 4" : undefined}
              strokeLinecap="round"
              strokeLinejoin="round"
              markerEnd={arrow ? `url(#sheet-arrow-${level})` : undefined}
            />
          );
        })}

        {project.start ? (() => {
          const startPlacement = project.placements.find((p) => p.id === project.start?.placementId);
          if (!startPlacement || startPlacement.cell.level !== level) return null;
          const cx = (startPlacement.cell.col - 1) * CELL;
          const cy = (startPlacement.cell.row - 1) * CELL;
          const side = startSideFor(startPlacement);
          const point =
            side === "W"
              ? { x: cx + 8, y: cy + 50 }
              : side === "E"
                ? { x: cx + 92, y: cy + 50 }
                : side === "N"
                  ? { x: cx + 50, y: cy + 8 }
                  : { x: cx + 50, y: cy + 92 };
          return (
            <g data-start="true">
              <line x1={point.x} y1={point.y} x2={cx + 50} y2={cy + 50} stroke="#c0392b" strokeWidth={4} />
              <circle cx={point.x} cy={point.y} r={7} fill="#c0392b" />
            </g>
          );
        })() : null}

        {route.finish?.cell && route.finish.cell.level === level ? (
          <circle
            data-finish={route.finish.kind}
            cx={(route.finish.cell.col - 1) * CELL + 50}
            cy={(route.finish.cell.row - 1) * CELL + 50}
            r={12}
            fill="none"
            stroke="#2e7d32"
            strokeWidth={4}
          />
        ) : null}

        {ballPoint ? <Ball point={ballPoint} cell={CELL} /> : null}

        {atLevel.map((placement) => (
          <g
            key={`number-${placement.id}`}
            transform={`translate(${(placement.cell.col - 1) * CELL} ${(placement.cell.row - 1) * CELL})`}
            pointerEvents="none"
          >
            <rect x={66} y={2} width={32} height={15} rx={3} fill="#fffdf8" opacity={0.92} />
            <text x={93} y={13} textAnchor="end" fontSize={12} fontWeight={700} fill="#1f5fa8">
              {getCube(placement.type).symbol}
            </text>
          </g>
        ))}

        {Array.from({ length: cols }, (_, index) => (
          <text
            key={`col-${index}`}
            x={(index + 0.5) * CELL}
            y={-5}
            textAnchor="middle"
            fontSize={9}
            fill="#556575"
          >
            {index + 1}
          </text>
        ))}
        {Array.from({ length: rows }, (_, index) => (
          <text
            key={`row-${index}`}
            x={-6}
            y={(index + 0.5) * CELL + 3}
            textAnchor="end"
            fontSize={9}
            fill="#556575"
          >
            {String.fromCharCode(65 + index)}
          </text>
        ))}

        {Array.from({ length: rows }, (_, rowIndex) =>
          Array.from({ length: cols }, (_, colIndex) => (
            <rect
              key={`hit-${colIndex + 1}-${rowIndex + 1}`}
              data-cell={`${colIndex + 1}-${rowIndex + 1}`}
              x={colIndex * CELL}
              y={rowIndex * CELL}
              width={CELL}
              height={CELL}
              fill="transparent"
              stroke="transparent"
              role="button"
              tabIndex={0}
              aria-label={`Уровень ${level}, ${String.fromCharCode(65 + rowIndex)}${colIndex + 1}`}
              onClick={() => onCellClick({ col: colIndex + 1, row: rowIndex + 1, level })}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  onCellClick({ col: colIndex + 1, row: rowIndex + 1, level });
                }
              }}
            />
          )),
        )}
      </svg>
    </section>
  );
}

