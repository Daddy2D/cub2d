import type { Cell, Project } from "../../shared/schema";
import type { RouteResult } from "../domain/solver";
import { Sheet } from "../render2d/Sheet";

export interface WorkspaceProps {
  project: Project;
  route: RouteResult;
  selectedId: string | null;
  level: number;
  maxLevel: number;
  mode: "stacked" | "side";
  zoom: number;
  playback?: { t: number; level?: number };
  onMode: (mode: "stacked" | "side") => void;
  onZoom: (zoom: number) => void;
  onCellClick: (cell: Cell) => void;
  onLevel: (level: number) => void;
}

export function Workspace({
  project,
  route,
  selectedId,
  level,
  maxLevel,
  mode,
  zoom,
  playback,
  onMode,
  onZoom,
  onCellClick,
  onLevel,
}: WorkspaceProps) {
  const levels = Array.from({ length: maxLevel }, (_, index) => index + 1);
  return (
    <div className="workspace">
      <div className="workspace-controls">
        <div className="view-toggle" role="group" aria-label="Вид">
          <button
            type="button"
            className={mode === "stacked" ? "active" : ""}
            onClick={() => onMode("stacked")}
          >
            Стопка
          </button>
          <button
            type="button"
            className={mode === "side" ? "active" : ""}
            onClick={() => onMode("side")}
          >
            Рядом
          </button>
        </div>
        <label className="zoom-control">
          Масштаб
          <input
            type="range"
            min={0.5}
            max={2}
            step={0.1}
            value={zoom}
            aria-label="Масштаб"
            onChange={(event) => onZoom(Number(event.target.value))}
          />
          <span>{Math.round(zoom * 100)}%</span>
        </label>
        <button type="button" onClick={() => onZoom(1)}>
          По ширине
        </button>
      </div>

      <div className={mode === "side" ? "sheets-row" : "sheets-stack"}>
        {mode === "side"
          ? levels.map((sheetLevel) => (
              <Sheet
                key={sheetLevel}
                project={project}
                level={sheetLevel}
                route={route}
                selectedId={selectedId}
                active={sheetLevel === level}
                zoom={zoom}
                mode="side"
                playback={playback}
                onCellClick={onCellClick}
                onActivate={() => onLevel(sheetLevel)}
              />
            ))
          : (
              <Sheet
                project={project}
                level={level}
                route={route}
                selectedId={selectedId}
                active
                zoom={zoom}
                mode="stacked"
                showLowerShadows
                playback={playback}
                onCellClick={onCellClick}
              />
            )}
      </div>
    </div>
  );
}
