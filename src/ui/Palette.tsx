import type { CubeTypeId, SetProfile } from "../../shared/schema";
import { getCube } from "../domain/catalog";
import { CUBE_TYPES, SET_PROFILES } from "../domain/inventory";

export interface PaletteProps {
  usage: Record<CubeTypeId, number>;
  selectedType: CubeTypeId;
  setProfile: SetProfile;
  onSelect: (type: CubeTypeId) => void;
}

export function Palette({ usage, selectedType, setProfile, onSelect }: PaletteProps) {
  const available = SET_PROFILES[setProfile];
  return (
    <aside className="palette" aria-label="Кубики">
      {CUBE_TYPES.map((type) => {
        const left = available[type] - usage[type];
        const symbol = getCube(type).symbol;
        return (
          <button
            key={String(type)}
            type="button"
            data-type={String(type)}
            className={selectedType === type ? "palette-item selected" : "palette-item"}
            onClick={() => onSelect(type)}
          >
            <span className="sr-only">Кубик {type === "MK" ? "MK" : type}</span>
            <span className="palette-symbol">{symbol}</span>
            <span className={left < 0 ? "palette-left negative" : "palette-left"}>{left}</span>
          </button>
        );
      })}
    </aside>
  );
}
