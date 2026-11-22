import type { Project } from "../../shared/schema";

export type FormId = 1 | 2 | 4;

export interface PrintOptions {
  form: FormId;
  color: boolean;
  includeCheck: boolean;
}

export interface PrintSlot {
  slotIndex: number;
  cols: number;
  rows: number;
  level?: number;
}

export interface PrintPage {
  index: number;
  total: number;
  slots: PrintSlot[];
}

export interface PrintWarning {
  code: "form-too-small";
  message: string;
}

export interface PrintPlan {
  pages: PrintPage[];
  warnings: PrintWarning[];
}

interface Bounds {
  cols: number;
  rows: number;
  minCol: number;
  minRow: number;
}

const FORM_SLOTS: Record<FormId, Array<{ cols: number; rows: number }>> = {
  1: [
    { cols: 11, rows: 8 },
    { cols: 11, rows: 8 },
  ],
  2: [
    { cols: 11, rows: 15 },
    { cols: 11, rows: 8 },
  ],
  4: Array.from({ length: 6 }, () => ({ cols: 5, rows: 8 })),
};

export function chooseForm(project: Project): FormId {
  if (project.grid.cols <= 5 && project.grid.rows <= 8) return 4;
  if (project.grid.cols <= 11 && project.grid.rows <= 8) return 1;
  return 2;
}

export function levelBounds(project: Project, level: number): Bounds {
  const placements = project.placements.filter((p) => p.cell.level === level);
  if (placements.length === 0) return { cols: 0, rows: 0, minCol: 1, minRow: 1 };
  const minCol = Math.min(...placements.map((p) => p.cell.col));
  const maxCol = Math.max(...placements.map((p) => p.cell.col));
  const minRow = Math.min(...placements.map((p) => p.cell.row));
  const maxRow = Math.max(...placements.map((p) => p.cell.row));
  return { cols: maxCol - minCol + 1, rows: maxRow - minRow + 1, minCol, minRow };
}

const emptyPage = (index: number, form: FormId): PrintPage => ({
  index,
  total: 0,
  slots: FORM_SLOTS[form].map((slot, slotIndex) => ({ ...slot, slotIndex })),
});

export function buildPrintPages(project: Project, options: PrintOptions): PrintPlan {
  const warnings: PrintWarning[] = [];
  if (options.form === 4 && project.grid.cols !== 5) {
    warnings.push({
      code: "form-too-small",
      message: "Бланк 4 рассчитан на сетку 5×8; выберите бланк 1 или 2",
    });
    return { pages: [], warnings };
  }

  const maxLevel = Math.max(1, ...project.placements.map((p) => p.cell.level));
  const slots = FORM_SLOTS[options.form];
  const maxSlotCols = Math.max(...slots.map((s) => s.cols));
  const maxSlotRows = Math.max(...slots.map((s) => s.rows));
  const bounds = Array.from({ length: maxLevel }, (_, index) => levelBounds(project, index + 1));
  if (bounds.some((b) => b.cols > maxSlotCols || b.rows > maxSlotRows)) {
    warnings.push({
      code: "form-too-small",
      message: "Схема не помещается на выбранный бланк без масштабирования",
    });
    return { pages: [], warnings };
  }

  const pages: PrintPage[] = [];
  for (let index = 0; index < bounds.length; index += 1) {
    const level = index + 1;
    const b = bounds[index];
    if (options.form === 2) {
      const page = emptyPage(pages.length + 1, 2);
      const slot = page.slots.find((candidate) => b.cols <= candidate.cols && b.rows <= candidate.rows);
      if (slot) slot.level = level;
      pages.push(page);
      continue;
    }
    let page = pages.find((candidate) =>
      candidate.slots.some((slot) => slot.level === undefined && b.cols <= slot.cols && b.rows <= slot.rows),
    );
    if (!page) {
      page = emptyPage(pages.length + 1, options.form);
      pages.push(page);
    }
    const slot = page.slots.find(
      (candidate) => candidate.level === undefined && b.cols <= candidate.cols && b.rows <= candidate.rows,
    );
    if (slot) slot.level = level;
  }

  for (const page of pages) page.total = pages.length;
  return { pages, warnings };
}
