import { describe, it, expect } from "vitest";
import { newId } from "../../src/domain/id";

describe("newId", () => {
  it("returns a UUID v4", () => {
    const id = newId();
    expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(newId()).not.toBe(id);
  });
});
