import type { Cell, Project } from "../../shared/schema";
import { useRef } from "react";
import type { RouteResult } from "../domain/solver";
import { Sheet, SHEET_BASE } from "../render2d/Sheet";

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
  const areaRef = useRef<HTMLDivElement>(null);
  const fit = () => {
    const width = areaRef.current?.clientWidth ?? 800;
    const count = mode === "side" ? levels.length : 1;
    const next =
      (width - 24) /
      (count * ((project.grid.cols * 100 + 36) / 100) * SHEET_BASE);
    onZoom(Math.min(2, Math.max(0.5, Math.round(next * 10) / 10)));
  };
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
        <button type="button" onClick={fit}>
          По ширине
        </button>
      </div>

      <div ref={areaRef} className={mode === "side" ? "sheets-row" : "sheets-stack"}>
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
                showLowerShadows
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
