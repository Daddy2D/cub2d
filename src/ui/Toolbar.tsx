import type { AutosaveStatus } from "./useAutosave";

export interface ToolbarProps {
  tool: "select" | "erase" | "start";
  canUndo: boolean;
  canRedo: boolean;
  autosave: AutosaveStatus;
  onUndo: () => void;
  onRedo: () => void;
  onTool: (tool: "select" | "erase" | "start") => void;
  onStart: () => void;
  onRotate: () => void;
  onFlip: () => void;
  onDelete: () => void;
  onPrint: () => void;
  on3D: () => void;
  onExport: () => void;
  onImport: () => void;
}

const autosaveLabel: Record<AutosaveStatus, string> = {
  saved: "Сохранено",
  saving: "Сохраняется…",
  error: "Ошибка сохранения",
};

export function Toolbar({
  tool,
  canUndo,
  canRedo,
  autosave,
  onUndo,
  onRedo,
  onTool,
  onStart,
  onRotate,
  onFlip,
  onDelete,
  onPrint,
  on3D,
  onExport,
  onImport,
}: ToolbarProps) {
  return (
    <div className="toolbar" role="toolbar" aria-label="Инструменты">
      <button type="button" onClick={onUndo} disabled={!canUndo}>
        Отменить
      </button>
      <button type="button" onClick={onRedo} disabled={!canRedo}>
        Повторить
      </button>
      <button type="button" className={tool === "select" ? "active" : ""} onClick={() => onTool("select")}>
        Выбрать
      </button>
      <button type="button" className={tool === "erase" ? "active" : ""} onClick={() => onTool("erase")}>
        Ластик
      </button>
      <button type="button" className={tool === "start" ? "active" : ""} onClick={onStart}>
        Старт
      </button>
      <button type="button" onClick={onRotate}>
        Повернуть
      </button>
      <button type="button" onClick={onFlip}>
        Перевернуть
      </button>
      <button type="button" onClick={onDelete}>
        Удалить
      </button>
      <button type="button" onClick={onPrint}>
        Печать
      </button>
      <button type="button" onClick={on3D}>
        3D
      </button>
      <button type="button" onClick={onExport}>
        Экспорт
      </button>
      <button type="button" onClick={onImport}>
        Импорт
      </button>
      <span className="autosave">{autosaveLabel[autosave]}</span>
    </div>
  );
}
