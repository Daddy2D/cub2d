// @vitest-environment node
import { describe, it, expect } from "vitest";
import { evaluate } from "../../src/domain/evaluate";
import { makeProject } from "../fixtures";

describe("solver performance", () => {
  it("evaluates 54 cubes in under 10 ms on average", () => {
    const placements = Array.from({ length: 54 }, (_, index) => ({
      id: `p${index}`,
      type: 1 as const,
      cell: {
        col: (index % 9) + 1,
        row: Math.floor(index / 9) + 1,
        level: 1,
      },
      rotation: 0 as const,
      flipped: false,
    }));
    const project = makeProject(placements, { grid: { cols: 11, rows: 15 } });
    const start = performance.now();
    for (let iteration = 0; iteration < 20; iteration += 1) {
      expect(() => evaluate(project)).not.toThrow();
    }
    const average = (performance.now() - start) / 20;
    expect(average).toBeLessThan(10);
  });
});
