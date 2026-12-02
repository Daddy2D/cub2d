import type { Project } from "../../shared/schema";
import type { RouteResult } from "./solver";

export interface Score {
  cubes: number;
  touches: number;
  touchPoints: number;
  total: number;
}

/**
 * Only cubes the marble actually uses and the support columns under them
 * score. Decorative cubes standing on the sheet are ignored.
 */
export function computeScore(project: Project, route: RouteResult): Score {
  const byId = new Map(project.placements.map((placement) => [placement.id, placement]));
  const byCell = new Map(
    project.placements.map((placement) => [
      `${placement.cell.col}:${placement.cell.row}:${placement.cell.level}`,
      placement,
    ]),
  );

  const functional = new Set(Object.keys(route.touches));
  if (project.start && byId.has(project.start.placementId)) {
    functional.add(project.start.placementId);
  }
  if (route.finish?.kind === "mk" && route.finish.cell) {
    const { col, row, level } = route.finish.cell;
    const mk = byCell.get(`${col}:${row}:${level}`);
    if (mk) functional.add(mk.id);
  }

  const counted = new Set(functional);
  for (const id of functional) {
    const placement = byId.get(id);
    if (!placement) continue;
    for (let level = placement.cell.level - 1; level >= 1; level -= 1) {
      const support = byCell.get(`${placement.cell.col}:${placement.cell.row}:${level}`);
      if (!support) break;
      counted.add(support.id);
    }
  }

  const cubes = counted.size;
  const touchCount = Object.values(route.touches).reduce((sum, value) => sum + value, 0);
  const touchPoints = touchCount * 2;
  return { cubes, touches: touchCount, touchPoints, total: cubes + touchPoints };
}
