import type { ValidationError } from "../domain/validation";

export interface StatusBarProps {
  currentLevel: number;
  maxLevel: number;
  score: number;
  status: "working" | "not-working";
  warnings: ValidationError[];
  onLevel: (level: number) => void;
  onAddLevel: () => void;
  onRemoveLevel: () => void;
  onShowWarnings: () => void;
}

export function StatusBar({
  currentLevel,
  maxLevel,
  score,
  status,
  warnings,
  onLevel,
  onAddLevel,
  onRemoveLevel,
  onShowWarnings,
}: StatusBarProps) {
  return (
    <footer className="status-bar">
      <div className="level-tabs" role="group" aria-label="Уровни">
        {Array.from({ length: maxLevel }, (_, index) => index + 1).map((level) => (
          <button
            key={level}
            type="button"
            className={level === currentLevel ? "active" : ""}
            onClick={() => onLevel(level)}
          >
            {level}
          </button>
        ))}
        <button type="button" onClick={onAddLevel} disabled={maxLevel >= 6}>
          +
        </button>
        <button type="button" onClick={onRemoveLevel} disabled={maxLevel <= 1}>
          −
        </button>
      </div>
      <span data-testid="workspace-status" className={`status ${status}`}>
        {status === "working" ? "Работает" : "Не работает"}
      </span>
      <span>Счёт: {score}</span>
      <button type="button" className={warnings.length ? "warning-count" : ""} onClick={onShowWarnings}>
        ⚠ {warnings.length}
      </button>
    </footer>
  );
}
