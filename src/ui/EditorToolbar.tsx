import type { AutosaveStatus } from "./useAutosave";

export interface EditorToolbarProps {
  title: string;
  canUndo: boolean;
  canRedo: boolean;
  autosave: AutosaveStatus;
  onUndo: () => void;
  onRedo: () => void;
  onPlay: () => void;
  onPause: () => void;
  onRestart: () => void;
  onStart: () => void;
  on3D: () => void;
  onPrint: () => void;
  onMore: () => void;
  onExport: () => void;
  onImport: () => void;
}

export function EditorToolbar({
  title,
  canUndo,
  canRedo,
  autosave,
  onUndo,
  onRedo,
  onPlay,
  onPause,
  onRestart,
  onStart,
  on3D,
  onPrint,
  onMore,
  onExport,
  onImport,
}: EditorToolbarProps) {
  return (
    <header className="draw-toolbar">
      <strong className="draw-title">{title || "CUBORO"}</strong>
      <button type="button" onClick={onUndo} disabled={!canUndo} aria-label="Отменить">
        ↶
      </button>
      <button type="button" onClick={onRedo} disabled={!canRedo} aria-label="Повторить">
        ↷
      </button>
      <span className="toolbar-sep" />
      <button type="button" onClick={onPlay} aria-label="Играть">
        ▶
      </button>
      <button type="button" onClick={onPause} aria-label="Пауза">
        ⏸
      </button>
      <button type="button" onClick={onRestart} aria-label="Сначала">
        ⟲
      </button>
      <button type="button" onClick={onStart}>
        Старт
      </button>
      <span className="toolbar-sep" />
      <button type="button" onClick={on3D}>
        3D
      </button>
      <button type="button" onClick={onPrint}>
        Печать
      </button>
      <button type="button" onClick={onExport}>
        Экспорт
      </button>
      <button type="button" onClick={onImport}>
        Импорт
      </button>
      <button type="button" onClick={onMore} aria-label="Ещё">
        ⋯
      </button>
      <span className="autosave">{autosave === "saved" ? "Сохранено" : autosave === "saving" ? "Сохраняется…" : "Ошибка"}</span>
    </header>
  );
}
