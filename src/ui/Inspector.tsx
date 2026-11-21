import type { Placement, Side } from "../../shared/schema";
import { getCube } from "../domain/catalog";
import type { Evaluation } from "../domain/evaluate";

export interface InspectorProps {
  evaluation: Evaluation;
  selected: Placement | null;
  onSetStart: (side: Side) => void;
  onClearStart: () => void;
}

const SIDES: Side[] = ["N", "E", "S", "W"];

export function Inspector({ evaluation, selected, onSetStart, onClearStart }: InspectorProps) {
  const touches = selected ? evaluation.route.touches[selected.id] ?? 0 : 0;
  return (
    <aside className="inspector" aria-label="Инспектор">
      <h2>Счёт</h2>
      <div className="score-total">{evaluation.score.total}</div>
      <dl className="score-breakdown">
        <dt>Кубики</dt>
        <dd>{evaluation.score.cubes}</dd>
        <dt>Касания</dt>
        <dd>{evaluation.score.touches}</dd>
        <dt>За касания</dt>
        <dd>{evaluation.score.touchPoints}</dd>
      </dl>

      {selected ? (
        <section className="selected-cube">
          <h3>Кубик {getCube(selected.type).symbol}</h3>
          <p>{getCube(selected.type).name}</p>
          <p>Поворот: {selected.rotation}°</p>
          <p>Перевёрнут: {selected.flipped ? "да" : "нет"}</p>
          <p>Касания: {touches}</p>
          {selected.type === 11 || selected.type === 12 ? (
            <div className="start-sides">
              <span>Сторона старта:</span>
              {SIDES.map((side) => (
                <button key={side} type="button" onClick={() => onSetStart(side)}>
                  {side}
                </button>
              ))}
              <button type="button" onClick={onClearStart}>
                Убрать старт
              </button>
            </div>
          ) : null}
        </section>
      ) : (
        <p className="muted">Выберите кубик на схеме</p>
      )}
    </aside>
  );
}
