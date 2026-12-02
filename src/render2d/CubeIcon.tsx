import type { CubeTypeId } from "../../shared/schema";
import { getCube } from "../domain/catalog";
import type { Orientation } from "../domain/types";
import { buildIsoModel } from "./iso";

export interface CubeIconProps {
  type: CubeTypeId;
  orientation?: Orientation;
  size?: number;
  count?: number;
  selected?: boolean;
  onClick?: () => void;
  title?: string;
}

const tones = {
  top: "#f0dfb8",
  left: "#d8bf8f",
  right: "#c7a876",
};

// The printed sheet uses the physical orientation; the small panel drawings
// show the mirror pair (5↔6, 7↔8, 9↔10) that teachers expect in the palette.
const ICON_TYPE: Partial<Record<CubeTypeId, CubeTypeId>> = {
  5: 6,
  6: 5,
  7: 8,
  8: 7,
  9: 10,
  10: 9,
};

export function CubeIcon({
  type,
  orientation = { rotation: 0, flipped: false },
  size = 64,
  count,
  selected = false,
  onClick,
  title,
}: CubeIconProps) {
  const model = buildIsoModel(ICON_TYPE[type] ?? type, orientation);
  const symbol = getCube(type).symbol;
  const label =
    title ??
    `Кубик ${type === "MK" ? "MK" : type}${count !== undefined ? `, осталось ${count}` : ""}`;
  return (
    <button
      type="button"
      className="cube-icon-button"
      title={label}
      onClick={onClick}
      disabled={!onClick}
      style={{ padding: 0, border: 0, background: "transparent", cursor: onClick ? "pointer" : "default" }}
    >
      <span className="sr-only">{label}</span>
      <svg
        data-iso-cube={String(type)}
        width={size}
        height={size}
        viewBox="0 0 100 100"
        aria-hidden="true"
        style={{ display: "block" }}
      >
      {model.faces.map((face) => (
        <path
          key={face.tone}
          d={face.d}
          fill={tones[face.tone]}
          stroke={selected ? "#e67e22" : "#8f764a"}
          strokeWidth={selected ? 4 : 1.5}
          strokeLinejoin="round"
        />
      ))}
      {model.channels.map((channel, index) =>
        channel.kind === "groove" ? (
          <path
            key={`c-${index}`}
            d={channel.d}
            fill="none"
            stroke="#fffaf0"
            strokeWidth={7}
            strokeLinecap="round"
          />
        ) : channel.kind === "cover" ? (
          <path
            key={`c-${index}`}
            d={channel.d}
            fill="none"
            stroke="#8f764a"
            strokeWidth={2}
            strokeDasharray="3 2"
          />
        ) : channel.kind === "tunnel" ? (
          <path
            key={`c-${index}`}
            d={channel.d}
            fill="none"
            stroke="#4b3620"
            strokeWidth={3}
            strokeDasharray="4 3"
            strokeLinecap="round"
          />
        ) : (
          <path key={`c-${index}`} d={channel.d} fill="#4b3620" stroke="#3a2a1a" strokeWidth={0.8} />
        ),
      )}
      {model.drop ? (
        model.drop.hidden ? (
          <circle
            cx={model.drop.cx}
            cy={model.drop.cy}
            r={model.drop.smooth ? 6.5 : 4.5}
            fill="none"
            stroke="#8f764a"
            strokeWidth={2}
            strokeDasharray="3 2"
          />
        ) : (
          <circle
            cx={model.drop.cx}
            cy={model.drop.cy}
            r={model.drop.smooth ? 6.5 : 4.5}
            fill="#3a2a1a"
          />
        )
      ) : null}
      <text x={92} y={14} textAnchor="end" fontSize={13} fontWeight={800} fill="#1f5fa8">
        {symbol}
      </text>
      {count !== undefined ? (
        <g>
          <rect x={72} y={76} width={24} height={19} rx={5} fill="#fff" stroke="#b9c9d8" />
          <text x={84} y={90} textAnchor="middle" fontSize={12} fontWeight={700} fill="#17212b">
            {count}
          </text>
        </g>
      ) : null}
      </svg>
    </button>
  );
}
