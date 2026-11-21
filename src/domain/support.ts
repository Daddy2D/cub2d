import type { Project } from "../../shared/schema";
import type { ValidationError } from "./validation";

const cellKey = (col: number, row: number, level: number): string => `${col}:${row}:${level}`;

export function supportErrors(project: Project): ValidationError[] {
  const occupied = new Set(
    project.placements.map((p) => cellKey(p.cell.col, p.cell.row, p.cell.level)),
  );
  const errors: ValidationError[] = [];
  for (const placement of project.placements) {
    if (placement.cell.level === 1) continue;
    const below = cellKey(placement.cell.col, placement.cell.row, placement.cell.level - 1);
    if (!occupied.has(below)) {
      errors.push({
        code: "floating",
        placementId: placement.id,
        cell: placement.cell,
        message: "Кубик висит: под ним нет опоры",
      });
    }
  }
  return errors;
}
