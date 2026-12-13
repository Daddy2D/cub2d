import { describe, it, expect, afterEach } from "vitest";
import { mkdtempSync, writeFileSync, existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { migrateLegacySqlite } from "../../server/legacyDb";

const originalCwd = process.cwd();
let dir: string | null = null;

afterEach(() => {
  process.chdir(originalCwd);
  if (dir) rmSync(dir, { recursive: true, force: true });
  dir = null;
});

describe("legacy SQLite migration", () => {
  it("copies cuboro.sqlite to cub2d.sqlite", () => {
    dir = mkdtempSync(join(tmpdir(), "cub2d-db-"));
    process.chdir(dir);
    writeFileSync("cuboro.sqlite", "old");
    migrateLegacySqlite("cub2d.sqlite");
    expect(existsSync("cub2d.sqlite")).toBe(true);
  });
  it("does not touch a custom database path", () => {
    dir = mkdtempSync(join(tmpdir(), "cub2d-db-"));
    process.chdir(dir);
    writeFileSync("cuboro.sqlite", "old");
    migrateLegacySqlite("custom.sqlite");
    expect(existsSync("custom.sqlite")).toBe(false);
  });
});
