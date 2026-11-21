import type { CubeTypeId } from "../../shared/schema";
import type { Orientation } from "../domain/types";
import { buildSymbolModel } from "./notation";

export interface CubeSymbolProps {
  type: CubeTypeId;
  orientation: Orientation;
  covered?: boolean;
  selected?: boolean;
}

export function CubeSymbol({ type, orientation, covered = false, selected = false }: CubeSymbolProps) {
  const model = buildSymbolModel(type, orientation, covered);
  return (
    <g data-cube-type={String(type)} data-selected={selected ? "true" : "false"}>
      <rect x={1} y={1} width={98} height={98} fill="url(#hatch)" stroke="#1f5fa8" strokeWidth={2} />
      {model.top.map((channel, index) =>
        channel.kind === "cover" ? (
          <path
            key={`top-${index}`}
            d={channel.d}
            fill="none"
            stroke="#1f5fa8"
            strokeWidth={2}
            strokeLinecap="round"
          />
        ) : (
          <g key={`top-${index}`}>
            <path d={channel.d} fill="none" stroke="#1f5fa8" strokeWidth={22} strokeLinecap="round" />
            <path d={channel.d} fill="none" stroke="#ffffff" strokeWidth={18} strokeLinecap="round" />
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
          strokeLinecap="round"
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
          strokeLinecap="round"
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
      <text x={93} y={13} textAnchor="end" fontSize={12} fontWeight={700} fill="#1f5fa8">
        {model.symbol}
      </text>
    </g>
  );
}
