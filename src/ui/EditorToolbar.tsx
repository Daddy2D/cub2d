import type { AutosaveStatus } from "./useAutosave";

export interface EditorToolbarProps {
  title: string;
  onTitleChange: (title: string) => void;
  canUndo: boolean;
  canRedo: boolean;
  autosave: AutosaveStatus;
  speed: number;
  onUndo: () => void;
  onRedo: () => void;
  onPlay: () => void;
  onPause: () => void;
  onRestart: () => void;
  onSpeed: (speed: number) => void;
  onStart: () => void;
  on3D: () => void;
  onPrint: () => void;
  onMore: () => void;
  onExport: () => void;
  onImport: () => void;
  onExit?: () => void;
}

export function EditorToolbar({
  title,
  onTitleChange,
  canUndo,
  canRedo,
  autosave,
  speed,
  onUndo,
  onRedo,
  onPlay,
  onPause,
  onRestart,
  onSpeed,
  onStart,
  on3D,
  onPrint,
  onMore,
  onExport,
  onImport,
  onExit,
}: EditorToolbarProps) {
  return (
    <header className="draw-toolbar">
      {onExit ? (
        <button type="button" onClick={onExit} aria-label="В меню" title="В меню">
          ←
        </button>
      ) : null}
      <input
        className="draw-title"
        aria-label="Название работы"
        value={title}
        onChange={(event) => onTitleChange(event.target.value)}
      />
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
      <select value={speed} aria-label="Скорость шарика" onChange={(event) => onSpeed(Number(event.target.value))}>
        <option value={0.5}>0.5×</option>
        <option value={1}>1×</option>
        <option value={2}>2×</option>
      </select>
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
