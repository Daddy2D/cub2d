import type { CubeTypeId, Placement } from "../../shared/schema";
import { getCube } from "../domain/catalog";
import { CUBE_TYPES, SET_PROFILES } from "../domain/inventory";
import { startSideFor } from "../domain/orientation";
import type { Evaluation } from "../domain/evaluate";
import { CubeIcon } from "../render2d/CubeIcon";

export interface CubePanelProps {
  usage: Record<CubeTypeId, number>;
  selectedType: CubeTypeId;
  setProfile: "standard54" | "standard50";
  selected: Placement | null;
  evaluation: Evaluation;
  onSelect: (type: CubeTypeId) => void;
  onRotate: () => void;
  onFlip: () => void;
  onDelete: () => void;
  onSetStart: () => void;
  onClearStart: () => void;
  onCollapse: () => void;
}

export function CubePanel({
  usage,
  selectedType,
  setProfile,
  selected,
  evaluation,
  onSelect,
  onRotate,
  onFlip,
  onDelete,
  onSetStart,
  onClearStart,
  onCollapse,
}: CubePanelProps) {
  const available = SET_PROFILES[setProfile];
  return (
    <aside className="cube-panel" aria-label="Кубики">
      <div className="cube-panel-head">
        <strong>{selected ? `Кубик ${getCube(selected.type).symbol}` : "Кубики"}</strong>
        <button type="button" onClick={onCollapse} aria-label="Свернуть панель">
          ›
        </button>
      </div>

      {selected ? (
        <div className="selected-preview">
          <CubeIcon type={selected.type} orientation={{ rotation: selected.rotation, flipped: selected.flipped }} size={92} />
          <div className="selected-actions">
            <button type="button" onClick={onRotate}>
              Повернуть
            </button>
            <button type="button" onClick={onFlip}>
              Перевернуть
            </button>
            <button type="button" onClick={onDelete}>
              Удалить
            </button>
          </div>
          {!selected.flipped && (selected.type === 11 || selected.type === 12) ? (
            <div className="start-sides">
              <span title="Шарик всегда выкатывается в сторону сброса">
                Старт: {startSideFor(selected)}
              </span>
              <button type="button" onClick={onSetStart}>
                Сделать стартом
              </button>
              <button type="button" onClick={onClearStart}>
                Убрать
              </button>
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="cube-grid">
        {CUBE_TYPES.map((type) => {
          const count = available[type] - usage[type];
          return (
            <div key={String(type)} className={selectedType === type ? "cube-choice selected" : "cube-choice"}>
              <CubeIcon
                type={type}
                count={count}
                selected={selectedType === type}
                onClick={() => onSelect(type)}
              />
            </div>
          );
        })}
      </div>

      <div className="panel-check">
        <strong>{evaluation.status === "working" ? "Работает" : "Не работает"}</strong>
        <span>Кубиков: {evaluation.score.cubes}</span>
        <span>Касания: {evaluation.score.touches}</span>
      </div>
    </aside>
  );
}
