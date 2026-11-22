import { describe, it, expect } from "vitest";
import { previewResize, applyResize } from "../../src/domain/sheet";
import { makeProject } from "../fixtures";

const placement = (id: string, col: number, row: number) => ({
  id, type: 2 as const, cell: { col, row, level: 1 }, rotation: 0 as const, flipped: false,
});

describe("sheet resize", () => {
  it("keeps the old grid and reports cubes outside a smaller preview", () => {
    const project = makeProject([placement("a", 1, 1), placement("b", 8, 1)]);
    const preview = previewResize(project, { cols: 6, rows: 8 });
    expect(preview.grid).toEqual({ cols: 6, rows: 8 });
    expect(preview.outside.map((p) => p.id)).toEqual(["b"]);
    expect(preview.canApply).toBe(false);
    expect(project.grid).toEqual({ cols: 11, rows: 8 });
  });
  it("applies only when every cube fits", () => {
    const project = makeProject([placement("a", 1, 1), placement("b", 6, 1)]);
    const preview = previewResize(project, { cols: 6, rows: 8 });
    expect(preview.canApply).toBe(true);
    expect(applyResize(project, { cols: 6, rows: 8 }).grid).toEqual({ cols: 6, rows: 8 });
    expect(() => applyResize(project, { cols: 5, rows: 8 })).toThrow(/границ/i);
  });
  it("does not delete cubes during a rejected shrink", () => {
    const project = makeProject([placement("a", 1, 1), placement("b", 8, 1)]);
    expect(previewResize(project, { cols: 5, rows: 8 }).outside).toHaveLength(1);
    expect(project.placements).toHaveLength(2);
  });
});
