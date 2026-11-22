import { describe, it, expect } from "vitest";
import { buildPrintPages, chooseForm } from "../../src/print/layout";
import { makeProject } from "../fixtures";

const opts = { form: 1 as const, color: true, includeCheck: false };

describe("print layout", () => {
  it("chooses form 1 for 11×8, form 2 for 11×15, form 4 for 5×8", () => {
    expect(chooseForm(makeProject([]))).toBe(1);
    expect(chooseForm(makeProject([], { grid: { cols: 11, rows: 15 } }))).toBe(2);
    expect(chooseForm(makeProject([], { grid: { cols: 5, rows: 8 } }))).toBe(4);
    expect(chooseForm(makeProject([], { grid: { cols: 5, rows: 15 } }))).toBe(2);
    expect(chooseForm(makeProject([], { grid: { cols: 8, rows: 8 } }))).toBe(1);
  });
  it("packs two levels per form-1 page and paginates", () => {
    const p = makeProject([
      { id: "a", type: 2, cell: { col: 1, row: 1, level: 1 }, rotation: 0, flipped: false },
      { id: "b", type: 2, cell: { col: 1, row: 1, level: 2 }, rotation: 0, flipped: false },
      { id: "c", type: 2, cell: { col: 1, row: 1, level: 3 }, rotation: 0, flipped: false },
    ]);
    const plan = buildPrintPages(p, opts);
    expect(plan.pages).toHaveLength(2);
    expect(plan.pages[0].slots.filter((s) => s.level).length).toBe(2);
    expect(plan.pages[1].slots.filter((s) => s.level).length).toBe(1);
    expect(plan.pages[0].total).toBe(2);
  });
  it("refuses form 4 for an 11-wide project", () => {
    const plan = buildPrintPages(makeProject([]), { ...opts, form: 4 });
    expect(plan.warnings).toContainEqual(expect.objectContaining({ code: "form-too-small" }));
    expect(plan.pages).toHaveLength(0);
  });
  it("packs a 5×8 project on form 4", () => {
    const p = makeProject([{ id: "a", type: 2, cell: { col: 1, row: 1, level: 1 }, rotation: 0, flipped: false }], { grid: { cols: 5, rows: 8 } });
    const plan = buildPrintPages(p, { ...opts, form: 4 });
    expect(plan.pages[0].slots.filter((s) => s.level).length).toBe(1);
  });
  it("accepts a 3×3 sheet on form 4", () => {
    const p = makeProject([], { grid: { cols: 3, rows: 3 } });
    const plan = buildPrintPages(p, { ...opts, form: 4 });
    expect(plan.warnings).toEqual([]);
    expect(plan.pages).toHaveLength(1);
  });
  it("gives each form-2 level its own page to avoid clipping", () => {
    const p = makeProject([
      { id: "a", type: 2, cell: { col: 1, row: 1, level: 1 }, rotation: 0, flipped: false },
      { id: "b", type: 2, cell: { col: 1, row: 1, level: 2 }, rotation: 0, flipped: false },
    ], { grid: { cols: 11, rows: 15 } });
    const plan = buildPrintPages(p, { ...opts, form: 2 });
    expect(plan.pages).toHaveLength(2);
    expect(plan.pages[0].slots.filter((s) => s.level)).toHaveLength(1);
    expect(plan.pages[1].slots.filter((s) => s.level)).toHaveLength(1);
  });
});
