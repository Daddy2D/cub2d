import { describe, it, expect } from "vitest";
import { pickNumberCorner } from "../../src/render2d/labels";

describe("number corner", () => {
  it("prefers top-right when free", () => {
    expect(pickNumberCorner([])).toBe("tr");
  });
  it("avoids a corner occupied by a channel", () => {
    expect(pickNumberCorner(["tr"])).toBe("tl");
  });
});
