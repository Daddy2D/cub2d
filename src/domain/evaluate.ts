import type { Project } from "../../shared/schema";
import { inventoryErrors } from "./inventory";
import { computeScore, type Score } from "./scoring";
import { solve, type RouteResult } from "./solver";
import { supportErrors } from "./support";
import type { ValidationError } from "./validation";

export interface Evaluation {
  route: RouteResult;
  errors: ValidationError[];
  status: "working" | "not-working";
  score: Score;
}

const errorKey = (error: ValidationError): string =>
  [
    error.code,
    error.placementId ?? "",
    error.cubeType === undefined ? "" : String(error.cubeType),
    error.cell ? `${error.cell.col}:${error.cell.row}:${error.cell.level}` : "",
  ].join("|");

export function evaluate(project: Project): Evaluation {
  const route = solve(project);
  const errors: ValidationError[] = [
    ...supportErrors(project),
    ...inventoryErrors(project),
    ...route.errors.map((error) => ({
      code: error.code,
      message: error.message,
      placementId: error.placementId,
      cell: error.cell,
    })),
  ];

  const start = project.start;
  if (start) {
    const startPlacement = project.placements.find((p) => p.id === start.placementId);
    if (startPlacement) {
      const above = project.placements.find(
        (p) =>
          p.cell.col === startPlacement.cell.col &&
          p.cell.row === startPlacement.cell.row &&
          p.cell.level === startPlacement.cell.level + 1,
      );
      if (above) {
        errors.push({
          code: "start-covered",
          placementId: startPlacement.id,
          cell: startPlacement.cell,
          message: "Старт накрыт кубиком сверху",
        });
      }
    }
  }

  const seen = new Set<string>();
  const unique = errors.filter((error) => {
    const key = errorKey(error);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  const score = computeScore(project, route.touches);
  return {
    route,
    errors: unique,
    status: unique.length === 0 && route.finish !== null ? "working" : "not-working",
    score,
  };
}
