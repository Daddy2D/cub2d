import type { Project } from "../../shared/schema";

export interface Score {
  cubes: number;
  touches: number;
  touchPoints: number;
  total: number;
}

export function computeScore(project: Project, touches: Record<string, number>): Score {
  const cubes = project.placements.length;
  const touchCount = Object.values(touches).reduce((sum, value) => sum + value, 0);
  const touchPoints = touchCount * 2;
  return { cubes, touches: touchCount, touchPoints, total: cubes + touchPoints };
}
