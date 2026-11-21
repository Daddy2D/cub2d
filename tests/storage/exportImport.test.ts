import { describe, it, expect } from "vitest";
import { exportProject, importProject } from "../../src/storage/exportImport";
import { makeProject } from "../fixtures";

describe("export/import", () => {
  it("round-trips a project", async () => {
    const p = makeProject([]);
    const text = await exportProject(p).text();
    expect(importProject(text).id).toBe(p.id);
  });
  it("rejects invalid JSON", () => {
    expect(() => importProject("{}")).toThrow(/проект/i);
  });
});
