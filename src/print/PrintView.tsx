import type { Cell, Project } from "../../shared/schema";
import { levelBounds, buildPrintPages, type PrintOptions } from "./layout";
import { CubeSymbol } from "../render2d/CubeSymbol";
import type { RouteResult } from "../domain/solver";
import "./print.css";

export interface PrintViewProps {
  project: Project;
  route: RouteResult;
  options: PrintOptions;
  onPrint: () => void;
}

const CELL = 100;

function SlotGrid({ project, level, route }: { project: Project; level: number; route: RouteResult }) {
  const bounds = levelBounds(project, level);
  const minCol = bounds.cols === 0 ? 1 : bounds.minCol;
  const minRow = bounds.rows === 0 ? 1 : bounds.minRow;
  const placements = project.placements.filter((p) => p.cell.level === level);
  const cols = Math.max(1, bounds.cols);
  const rows = Math.max(1, bounds.rows);

  return (
    <svg
      className="print-grid"
      data-level={level}
      viewBox={`0 0 ${cols * CELL} ${rows * CELL}`}
      style={{ width: `${cols * 11}mm`, height: `${rows * 11}mm` }}
      role="img"
      aria-label={`Уровень ${level}`}
    >
      <defs>
        <pattern id="hatch" patternUnits="userSpaceOnUse" width={6} height={6}>
          <path d="M 0 6 L 6 0" stroke="#9fc3e8" strokeWidth={1.2} />
        </pattern>
      </defs>

      {placements.map((placement) => (
        <g
          key={placement.id}
          transform={`translate(${(placement.cell.col - minCol) * CELL} ${(placement.cell.row - minRow) * CELL})`}
        >
          <CubeSymbol
            type={placement.type}
            orientation={{ rotation: placement.rotation, flipped: placement.flipped }}
            covered={project.placements.some(
              (candidate) =>
                candidate.cell.col === placement.cell.col &&
                candidate.cell.row === placement.cell.row &&
                candidate.cell.level === placement.cell.level + 1,
            )}
          />
        </g>
      ))}

      {route.segments.map((segment, index) => {
        const points = segment.path.filter((p) => p.z >= level - 1.01 && p.z <= level + 0.01);
        if (points.length < 2) return null;
        const value = points
          .map((p) => `${(p.x - (minCol - 1)) * CELL},${(-p.y - (minRow - 1)) * CELL}`)
          .join(" ");
        return (
          <polyline
            key={`route-${index}`}
            points={value}
            fill="none"
            stroke="#c0392b"
            strokeWidth={3}
            strokeDasharray={segment.kind === "tunnel" || segment.kind === "drop" ? "6 4" : undefined}
          />
        );
      })}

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
    </svg>
  );
}

const cellLabel = (cell: Cell): string =>
  `${String.fromCharCode(64 + cell.row)}${cell.col}, уровень ${cell.level}`;

export function PrintView({ project, route, options, onPrint }: PrintViewProps) {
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
                  <SlotGrid project={project} level={slot.level!} route={route} />
                </div>
              ))}
          </div>

          {options.includeCheck ? (
            <div className="sheet-check">
              <strong>Счёт:</strong> {route.touches ? Object.values(route.touches).reduce((a, b) => a + b, 0) * 2 + project.placements.length : project.placements.length}
              <span> · Кубиков: {project.placements.length}</span>
              <span> · Касания: {Object.values(route.touches).reduce((a, b) => a + b, 0)}</span>
              {route.finish ? <span> · Финиш: {route.finish.kind === "mk" ? "MK" : "стол"}</span> : null}
              {route.errors.length > 0 ? <span> · Не работает</span> : null}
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
