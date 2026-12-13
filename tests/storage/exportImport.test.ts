import { describe, it, expect } from "vitest";
import { exportProject, exportWorks, importProject, importWorks } from "../../src/storage/exportImport";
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
  it("round-trips a works archive", async () => {
    const a = makeProject([], { title: "A" });
    const b = makeProject([], { title: "B" });
    const text = await exportWorks([a, b]).text();
    const imported = importWorks(text);
    expect(imported.map((p) => p.title)).toEqual(["A", "B"]);
  });
  it("imports a single project through the archive importer", () => {
    const p = makeProject([], { title: "One" });
    expect(importWorks(JSON.stringify(p))[0].id).toBe(p.id);
  });
  it("imports an archive with an unknown kind", () => {
    const p = makeProject([], { title: "Legacy" });
    const text = JSON.stringify({ kind: "legacy-works", projects: [p] });
    expect(importWorks(text)[0].id).toBe(p.id);
  });
  it("rejects an empty archive", () => {
    expect(() => importWorks(JSON.stringify({ kind: "cub2d-works", projects: [] }))).toThrow(/работ/i);
  });
});
