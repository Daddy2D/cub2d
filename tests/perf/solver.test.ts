// @vitest-environment node
import { describe, it, expect } from "vitest";
import type { Placement } from "../../shared/schema";
import { evaluate } from "../../src/domain/evaluate";
import { makeProject } from "../fixtures";

describe("solver performance", () => {
  it("evaluates 54 cubes in under 10 ms on average", () => {
    const placements: Placement[] = Array.from({ length: 52 }, (_, index) => ({
      id: `p${index}`,
      type: 1 as const,
      cell: {
        col: (index % 9) + 1,
        row: Math.floor(index / 9) + 1,
        level: 1,
      },
      rotation: 0 as const,
      flipped: false,
    })).filter((placement) => !(
      placement.cell.col === 1 && placement.cell.row === 1
    ) && !(placement.cell.col === 2 && placement.cell.row === 1));
    placements.push(
      { id: "start", type: 11, cell: { col: 1, row: 1, level: 1 }, rotation: 0, flipped: false },
      { id: "mk", type: "MK", cell: { col: 2, row: 1, level: 1 }, rotation: 0, flipped: false },
    );
    const project = makeProject(placements, {
      grid: { cols: 11, rows: 15 },
      start: { placementId: "start", side: "W" },
    });
    const start = performance.now();
    for (let iteration = 0; iteration < 20; iteration += 1) {
      expect(() => evaluate(project)).not.toThrow();
    }
    const average = (performance.now() - start) / 20;
    expect(average).toBeLessThan(10);
  });
});
