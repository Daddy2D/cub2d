import { useId } from "react";
import type { CubeTypeId } from "../../shared/schema";
import type { Orientation } from "../domain/types";
import { pickNumberCorner } from "./labels";
import { buildSymbolModel } from "./notation";

export interface CubeSymbolProps {
  type: CubeTypeId;
  orientation: Orientation;
  covered?: boolean;
  selected?: boolean;
  /** False when the parent draws the number on a layer above the route. */
  showNumber?: boolean;
}

export function CubeSymbol({ type, orientation, covered = false, selected = false, showNumber = true }: CubeSymbolProps) {
  const model = buildSymbolModel(type, orientation, covered);
  const corner = pickNumberCorner([]);
  const clipId = `cell-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const badge = {
    tr: { x: 66, y: 2, textX: 93, textY: 13, anchor: "end" as const },
    tl: { x: 2, y: 2, textX: 7, textY: 13, anchor: "start" as const },
    bl: { x: 2, y: 84, textX: 7, textY: 96, anchor: "start" as const },
    br: { x: 66, y: 84, textX: 93, textY: 96, anchor: "end" as const },
  }[corner];
  return (
    <g data-cube-type={String(type)} data-selected={selected ? "true" : "false"}>
      <defs>
        <clipPath id={clipId}>
          <rect x={0} y={0} width={100} height={100} />
        </clipPath>
      </defs>
      <rect x={1} y={1} width={98} height={98} fill="url(#hatch)" stroke="#1f5fa8" strokeWidth={2} />
      <g clipPath={`url(#${clipId})`}>
        {model.top.map((channel, index) =>
          channel.kind === "cover" ? (
            <path
              key={`top-${index}`}
              d={channel.d}
              fill="none"
              stroke="#1f5fa8"
              strokeWidth={2}
              strokeLinecap="butt"
            />
          ) : (
            <g key={`top-${index}`}>
              <path d={channel.d} fill="none" stroke="#1f5fa8" strokeWidth={22} strokeLinecap="butt" />
              <path d={channel.d} fill="none" stroke="#ffffff" strokeWidth={18} strokeLinecap="butt" />
            </g>
          ),
        )}
        {model.bottom.map((channel, index) => (
          <path
            key={`bottom-${index}`}
            d={channel.d}
            fill="none"
            stroke="#1f5fa8"
            strokeWidth={2}
            strokeLinecap="butt"
          />
        ))}
        {model.tunnels.map((channel, index) => (
          <path
            key={`tunnel-${index}`}
            d={channel.d}
            fill="none"
            stroke="#1f5fa8"
            strokeWidth={2}
            strokeDasharray="5 4"
            strokeLinecap="butt"
          />
        ))}
        {model.drop ? (
          <g>
            {model.drop.sideLine ? (
              <path d={model.drop.sideLine} fill="none" stroke="#1f5fa8" strokeWidth={2} strokeDasharray="4 3" />
            ) : null}
            <circle cx={model.drop.cx} cy={model.drop.cy} r={8} fill="#101820" />
          </g>
        ) : null}
      </g>
      {showNumber ? (
        <g data-number-corner={corner}>
          <rect x={badge.x} y={badge.y} width={32} height={15} rx={3} fill="#fffdf8" opacity={0.92} />
          <text x={badge.textX} y={badge.textY} textAnchor={badge.anchor} fontSize={12} fontWeight={700} fill="#1f5fa8">
            {model.symbol}
          </text>
        </g>
      ) : null}
    </g>
  );
}

