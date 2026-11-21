export interface LevelBarProps {
  currentLevel: number;
  maxLevel: number;
  showUpper: boolean;
  onSelect: (level: number) => void;
  onAdd: () => void;
  onRemove: () => void;
  onToggleUpper: () => void;
}

export function LevelBar({
  currentLevel,
  maxLevel,
  showUpper,
  onSelect,
  onAdd,
  onRemove,
  onToggleUpper,
}: LevelBarProps) {
  return (
    <div className="level-bar" aria-label="Уровни">
      {Array.from({ length: maxLevel }, (_, index) => index + 1).map((level) => (
        <button
          key={level}
          type="button"
          className={level === currentLevel ? "level active" : "level"}
          onClick={() => onSelect(level)}
        >
          Уровень {level}
        </button>
      ))}
      <button type="button" onClick={onAdd} disabled={maxLevel >= 6}>
        + уровень
      </button>
      <button type="button" onClick={onRemove} disabled={maxLevel <= 1}>
        − уровень
      </button>
      <label className="upper-toggle">
        <input type="checkbox" checked={showUpper} onChange={onToggleUpper} />
        Показать верхние
      </label>
    </div>
  );
}
