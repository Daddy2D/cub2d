export type Corner = "tl" | "tr" | "bl" | "br";

const ORDER: Corner[] = ["tr", "tl", "bl", "br"];

export function pickNumberCorner(occupied: Corner[]): Corner {
  return ORDER.find((corner) => !occupied.includes(corner)) ?? "tr";
}
