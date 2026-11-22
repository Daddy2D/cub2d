import { describe, it, expect } from "vitest";
import { ProjectSchema } from "../../shared/schema";

const base = {
  schemaVersion: 1, id: "p1", title: "Тест", authors: "Аня",
  date: "2026-11-22", setProfile: "standard54",
  grid: { cols: 11, rows: 8 }, placements: [], start: null,
  createdAt: "2026-11-22T10:00:00.000Z", updatedAt: "2026-11-22T10:00:00.000Z",
  revision: 0,
};

describe("ProjectSchema", () => {
  it("accepts the default project", () => {
    expect(ProjectSchema.parse(base).grid).toEqual({ cols: 11, rows: 8 });
  });
  it("rejects a column outside the grid", () => {
    const bad = { ...base, placements: [{ id: "a", type: 2, cell: { col: 12, row: 1, level: 1 }, rotation: 0, flipped: false }] };
    expect(ProjectSchema.safeParse(bad).success).toBe(false);
  });
  it("accepts a 5×15 grid", () => {
    expect(ProjectSchema.safeParse({ ...base, grid: { cols: 5, rows: 15 } }).success).toBe(true);
  });
  it("rejects a 2×15 grid", () => {
    expect(ProjectSchema.safeParse({ ...base, grid: { cols: 2, rows: 15 } }).success).toBe(false);
  });
  it("rejects duplicate placement ids", () => {
    const p = { id: "a", type: 2, cell: { col: 1, row: 1, level: 1 }, rotation: 0, flipped: false };
    const bad = { ...base, placements: [p, { ...p, cell: { col: 2, row: 1, level: 1 } }] };
    expect(ProjectSchema.safeParse(bad).success).toBe(false);
  });
});
