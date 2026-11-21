import type { ValidationError } from "../domain/validation";

export interface WarningsProps {
  errors: ValidationError[];
  noFinish?: boolean;
  onFocus: (cell: NonNullable<ValidationError["cell"]>) => void;
}

export function Warnings({ errors, noFinish = false, onFocus }: WarningsProps) {
  const all = [...errors];
  if (noFinish && !all.some((error) => error.message === "Нет финиша")) {
    all.push({ code: "no-finish", message: "Нет финиша" });
  }
  if (all.length === 0) {
    return <div className="warnings ok">Проверка пройдена</div>;
  }
  return (
    <div className="warnings" aria-label="Проверка">
      {all.map((error, index) => (
        <button
          key={`${error.code}-${index}`}
          type="button"
          className="warning"
          onClick={() => {
            if (error.cell) onFocus(error.cell);
          }}
        >
          {error.message}
        </button>
      ))}
    </div>
  );
}
