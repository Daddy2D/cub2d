import type { Grid, Placement, Project } from "../../shared/schema";

export interface ResizePreview {
  grid: Grid;
  outside: Placement[];
  canApply: boolean;
}

export function previewResize(project: Project, grid: Grid): ResizePreview {
  const outside = project.placements.filter(
    (placement) => placement.cell.col > grid.cols || placement.cell.row > grid.rows,
  );
  return { grid, outside, canApply: outside.length === 0 };
}

export function applyResize(project: Project, grid: Grid): Project {
  const preview = previewResize(project, grid);
  if (!preview.canApply) {
    throw new Error("Сначала перенесите кубики за границы");
  }
  return {
    ...project,
    grid,
    updatedAt: new Date().toISOString(),
  };
}
