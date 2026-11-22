import { useEffect, useState } from "react";
import type { Grid, Project } from "../../shared/schema";
import { previewResize } from "../domain/sheet";

export interface SheetSizeDialogProps {
  open: boolean;
  project: Project;
  onApply: (project: Project) => void;
  onClose: () => void;
}

export function SheetSizeDialog({ open, project, onApply, onClose }: SheetSizeDialogProps) {
  const [cols, setCols] = useState(project.grid.cols);
  const [rows, setRows] = useState(project.grid.rows);

  useEffect(() => {
    if (open) {
      setCols(project.grid.cols);
      setRows(project.grid.rows);
    }
  }, [open, project.grid.cols, project.grid.rows]);

  if (!open) return null;

  const grid: Grid = {
    cols: Math.min(11, Math.max(3, cols || 3)),
    rows: Math.min(15, Math.max(3, rows || 3)),
  };
  const preview = previewResize(project, grid);

  return (
    <div className="dialog-backdrop" role="presentation">
      <section className="dialog" role="dialog" aria-modal="true" aria-label="Размер листа">
        <h2>Размер листа</h2>
        <label>
          Колонки
          <input type="number" min={3} max={11} value={cols} onChange={(event) => setCols(Number(event.target.value))} />
        </label>
        <label>
          Ряды
          <input type="number" min={3} max={15} value={rows} onChange={(event) => setRows(Number(event.target.value))} />
        </label>
        <p className="muted">
          Новый размер: {grid.cols} × {grid.rows}
        </p>
        {preview.outside.length > 0 ? (
          <div className="dialog-warning">
            <strong>Кубики вне листа: {preview.outside.length}</strong>
            <ul>
              {preview.outside.map((placement) => (
                <li key={placement.id}>
                  {String.fromCharCode(64 + placement.cell.row)}
                  {placement.cell.col}, уровень {placement.cell.level}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        <div className="dialog-actions">
          <button type="button" onClick={onClose}>
            Отмена
          </button>
          <button type="button" disabled={!preview.canApply} onClick={() => onApply({ ...project, grid })}>
            Применить
          </button>
        </div>
      </section>
    </div>
  );
}
