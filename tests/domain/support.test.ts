import { describe, it, expect } from "vitest";
import { supportErrors } from "../../src/domain/support";
import { makeProject } from "../fixtures";

describe("support", () => {
  it("flags a cube on level 2 with an empty cell below", () => {
    const p = makeProject([{ id: "a", type: 2, cell: { col: 1, row: 1, level: 2 }, rotation: 0, flipped: false }]);
    expect(supportErrors(p)).toContainEqual(expect.objectContaining({ code: "floating", placementId: "a" }));
  });
  it("accepts a supported stack", () => {
    const p = makeProject([
      { id: "a", type: 1, cell: { col: 1, row: 1, level: 1 }, rotation: 0, flipped: false },
      { id: "b", type: 2, cell: { col: 1, row: 1, level: 2 }, rotation: 0, flipped: false },
    ]);
    expect(supportErrors(p)).toEqual([]);
  });
});
