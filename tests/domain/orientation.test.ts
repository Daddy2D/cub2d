import { describe, it, expect } from "vitest";
import { orientations, matrixFor, transformSide, effectiveGrooves, startSideFor } from "../../src/domain/orientation";

describe("orientations", () => {
  it("has exactly 8 unique matrices", () => {
    const keys = new Set(orientations().map((o) => matrixFor(o).join(",")));
    expect(orientations()).toHaveLength(8);
    expect(keys.size).toBe(8);
  });
  it("rotates north to east at 90° clockwise", () => {
    expect(transformSide({ rotation: 90, flipped: false }, "N")).toBe("E");
  });
  it("flips north to south and leaves east/west unchanged", () => {
    const f = { rotation: 0 as const, flipped: true };
    expect(transformSide(f, "N")).toBe("S");
    expect(transformSide(f, "S")).toBe("N");
    expect(transformSide(f, "E")).toBe("E");
    expect(transformSide(f, "W")).toBe("W");
  });
  it("moves a flipped cube 2 groove to the bottom", () => {
    expect(effectiveGrooves(2, { rotation: 0, flipped: true }).top).toHaveLength(0);
    expect(effectiveGrooves(2, { rotation: 0, flipped: true }).bottom).toHaveLength(1);
  });
  it("starts 11/12 opposite the drop outlet", () => {
    expect(startSideFor({ rotation: 0, flipped: false })).toBe("W");
    expect(startSideFor({ rotation: 90, flipped: false })).toBe("N");
    expect(startSideFor({ rotation: 180, flipped: false })).toBe("E");
    expect(startSideFor({ rotation: 270, flipped: false })).toBe("S");
  });
});
