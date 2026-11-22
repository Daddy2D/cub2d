import type { Cell, Project } from "../../shared/schema";
import { buildPrintPages, type PrintOptions } from "./layout";
import { getCube } from "../domain/catalog";
import { CubeSymbol } from "../render2d/CubeSymbol";
import { smoothPath } from "../render2d/smooth";
import { segmentLevel, type RouteResult } from "../domain/solver";
import type { Evaluation } from "../domain/evaluate";
import "./print.css";

export interface PrintViewProps {
  project: Project;
  route: RouteResult;
  options: PrintOptions;
  evaluation?: Evaluation;
  onPrint: () => void;
}

const CELL = 100;

function SlotGrid({
  project,
  level,
  route,
  cols,
  rows,
}: {
  project: Project;
  level: number;
  route: RouteResult;
  cols: number;
  rows: number;
}) {
  const placements = project.placements.filter((p) => p.cell.level === level);
  const activeIds = new Set(
    route.segments.flatMap((segment) => (segment.placementId ? [segment.placementId] : [])),
  );
  const margin = 26;

  return (
    <svg
      className="print-grid"
      data-level={level}
      viewBox={`${-margin} ${-margin} ${cols * CELL + margin * 2} ${rows * CELL + margin * 2}`}
      style={{
        width: `${((cols * CELL + margin * 2) / CELL) * 11}mm`,
        height: `${((rows * CELL + margin * 2) / CELL) * 11}mm`,
      }}
      role="img"
      aria-label={`Уровень ${level}`}
    >
      <defs>
        <pattern id="hatch" patternUnits="userSpaceOnUse" width={6} height={6}>
          <path d="M 0 6 L 6 0" stroke="#9fc3e8" strokeWidth={1.2} />
        </pattern>
        <marker id="print-arrow" markerWidth={8} markerHeight={8} refX={6} refY={3} orient="auto">
          <path d="M 0 0 L 8 3 L 0 6 z" fill="#c0392b" />
        </marker>
      </defs>

      {Array.from({ length: cols + 1 }, (_, index) => (
        <line
          key={`v-${index}`}
          x1={index * CELL}
          y1={0}
          x2={index * CELL}
          y2={rows * CELL}
          stroke="#c9d6e4"
          strokeWidth={1}
        />
      ))}
      {Array.from({ length: rows + 1 }, (_, index) => (
        <line
          key={`h-${index}`}
          x1={0}
          y1={index * CELL}
          x2={cols * CELL}
          y2={index * CELL}
          stroke="#c9d6e4"
          strokeWidth={1}
        />
      ))}

      {placements.map((placement) => (
        <g
          key={`shadow-${placement.id}`}
          transform={`translate(${(placement.cell.col - 1) * CELL} ${(placement.cell.row - 1) * CELL})`}
        >
          <rect x={2} y={2} width={CELL - 4} height={CELL - 4} fill="#eeeeee" stroke="#d0d0d0" />
        </g>
      ))}

      {project.placements
        .filter((placement) => placement.cell.level < level)
        .map((placement) => (
          <g
            key={`lower-${placement.id}`}
            transform={`translate(${(placement.cell.col - 1) * CELL} ${(placement.cell.row - 1) * CELL})`}
          >
            <rect x={2} y={2} width={CELL - 4} height={CELL - 4} fill="#f0f0f0" stroke="#dcdcdc" />
          </g>
        ))}

      {placements.map((placement) => (
        <g
          key={placement.id}
          transform={`translate(${(placement.cell.col - 1) * CELL} ${(placement.cell.row - 1) * CELL})`}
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
            d={d}
            fill="none"
            stroke="#c0392b"
            strokeWidth={3}
            strokeDasharray={hidden ? "6 4" : undefined}
            markerEnd={arrow ? "url(#print-arrow)" : undefined}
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
        return (
          <g>
            <line x1={point.x} y1={point.y} x2={cx + 50} y2={cy + 50} stroke="#c0392b" strokeWidth={4} />
            <circle cx={point.x} cy={point.y} r={7} fill="#c0392b" />
          </g>
        );
      })() : null}

      {route.finish?.cell && route.finish.cell.level === level ? (
        <circle
          cx={(route.finish.cell.col - 1) * CELL + 50}
          cy={(route.finish.cell.row - 1) * CELL + 50}
          r={12}
          fill="none"
          stroke="#2e7d32"
          strokeWidth={4}
        />
      ) : null}

      {placements.map((placement) => (
        <g
          key={`num-${placement.id}`}
          transform={`translate(${(placement.cell.col - 1) * CELL} ${(placement.cell.row - 1) * CELL})`}
        >
          <rect x={66} y={2} width={32} height={15} rx={3} fill="#fffdf8" opacity={0.92} />
          <text x={93} y={13} textAnchor="end" fontSize={12} fontWeight={700} fill="#1f5fa8">
            {getCube(placement.type).symbol}
          </text>
        </g>
      ))}

      {Array.from({ length: cols }, (_, index) => (
        <text key={`pc-${index}`} x={(index + 0.5) * CELL} y={-6} textAnchor="middle" fontSize={18} fill="#556575">
          {index + 1}
        </text>
      ))}
      {Array.from({ length: rows }, (_, index) => (
        <text key={`pr-${index}`} x={-6} y={(index + 0.5) * CELL + 6} textAnchor="end" fontSize={18} fill="#556575">
          {String.fromCharCode(65 + index)}
        </text>
      ))}

    </svg>
  );
}

const cellLabel = (cell: Cell): string =>
  `${String.fromCharCode(64 + cell.row)}${cell.col}, уровень ${cell.level}`;

export function PrintView({ project, route, options, evaluation, onPrint }: PrintViewProps) {
  const plan = buildPrintPages(project, options);
  return (
    <div className={options.color ? "print-root" : "print-root bw"}>
      <div className="print-actions no-print">
        <button type="button" onClick={onPrint}>
          Печать
        </button>
        {plan.warnings.map((warning) => (
          <span key={warning.code} className="print-warning">
            {warning.message}
          </span>
        ))}
      </div>

      {plan.pages.map((page) => (
        <section key={page.index} className="sheet" data-sheet={page.index}>
          <header className="sheet-header">
            <div>
              <strong>Задание:</strong> {project.title || "—"}
            </div>
            <div>
              <strong>Дата:</strong> {project.date}
            </div>
            <div>
              <strong>Имя (имена):</strong> {project.authors || "—"}
            </div>
            <div>
              <strong>Заголовок:</strong> {project.title || "—"}
            </div>
            <div className="sheet-number">
              Лист {page.index} из {page.total}
            </div>
          </header>

          <div className="sheet-body">
            {page.slots
              .filter((slot) => slot.level !== undefined)
              .map((slot) => (
                <div key={slot.slotIndex} className="slot">
                  <div className="slot-level">Уровень: {slot.level}</div>
                  <SlotGrid project={project} level={slot.level!} route={route} cols={slot.cols} rows={slot.rows} />
                </div>
              ))}
          </div>

          {options.includeCheck ? (
            <div className="sheet-check">
              <strong>Счёт:</strong>{" "}
              {evaluation
                ? evaluation.score.total
                : Object.values(route.touches).reduce((a, b) => a + b, 0) * 2 + project.placements.length}
              <span> · Кубиков: {evaluation?.score.cubes ?? project.placements.length}</span>
              <span> · Касания: {evaluation?.score.touches ?? Object.values(route.touches).reduce((a, b) => a + b, 0)}</span>
              {route.finish ? <span> · Финиш: {route.finish.kind === "mk" ? "MK" : "стол"}</span> : null}
              <span> · {evaluation ? (evaluation.status === "working" ? "Работает" : "Не работает") : route.errors.length > 0 ? "Не работает" : "Работает"}</span>
              {evaluation && evaluation.errors.length > 0 ? (
                <div className="sheet-errors">{evaluation.errors.map((error) => error.message).join("; ")}</div>
              ) : null}
            </div>
          ) : null}

          <footer className="sheet-footer">
            <div className="legend">
              <span>— жёлоб</span>
              <span>--- туннель</span>
              <span>— невидимый жёлоб</span>
              <span>● сброс</span>
              <span>→ старт</span>
              <span>✓ финиш</span>
            </div>
            <div className="sheet-coords">
              {project.placements.map((p) => `${cellLabel(p.cell)}: ${p.type}`).join(" · ")}
            </div>
          </footer>
        </section>
      ))}
    </div>
  );
}
