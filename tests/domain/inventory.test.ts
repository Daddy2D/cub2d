import { describe, it, expect } from "vitest";
import { SET_PROFILES, inventoryErrors, usage } from "../../src/domain/inventory";
import { makeProject } from "../fixtures";

describe("inventory", () => {
  it("has the Standard 54 totals", () => {
    const total = Object.values(SET_PROFILES.standard54).reduce((a, b) => a + b, 0);
    expect(total).toBe(54);
    expect(SET_PROFILES.standard54[1]).toBe(23);
  });
  it("has the Standard 50 totals", () => {
    const total = Object.values(SET_PROFILES.standard50).reduce((a, b) => a + b, 0);
    expect(total).toBe(50);
    expect(SET_PROFILES.standard50[1]).toBe(19);
  });
  it("reports a shortage without throwing", () => {
    const p = makeProject(Array.from({ length: 3 }, (_, i) => ({ id: `a${i}`, type: 5 as const, cell: { col: i + 1, row: 1, level: 1 }, rotation: 0 as const, flipped: false })));
    expect(usage(p)[5]).toBe(3);
    expect(inventoryErrors(p)).toContainEqual(expect.objectContaining({ code: "inventory", cubeType: 5 }));
  });
});
