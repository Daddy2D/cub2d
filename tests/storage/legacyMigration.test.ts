import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { openDB } from "idb";
import { openDb } from "../../src/storage/db";
import { migrateLegacyStorage } from "../../src/storage/legacyMigration";
import { makeProject } from "../fixtures";

const deleteDatabase = (name: string): Promise<void> =>
  new Promise((resolve) => {
    const request = indexedDB.deleteDatabase(name);
    request.onsuccess = () => resolve();
    request.onerror = () => resolve();
    request.onblocked = () => resolve();
  });

describe("legacy migration", () => {
  beforeEach(async () => {
    localStorage.clear();
    sessionStorage.clear();
    await deleteDatabase("cuboro");
  });
  afterEach(async () => {
    await deleteDatabase("cuboro");
  });

  it("copies old local and session keys", () => {
    localStorage.setItem("cuboro-view", "side");
    localStorage.setItem("cuboro-zoom", "1.4");
    localStorage.setItem("cuboro-sync-queue:p1", "[]");
    sessionStorage.setItem("cuboro-session", '{"token":"x"}');
    sessionStorage.setItem("cuboro-teacher", '{"token":"y"}');

    migrateLegacyStorage();

    expect(localStorage.getItem("cub2d-view")).toBe("side");
    expect(localStorage.getItem("cub2d-zoom")).toBe("1.4");
    expect(localStorage.getItem("cub2d-sync-queue:p1")).toBe("[]");
    expect(sessionStorage.getItem("cub2d-session")).toBe('{"token":"x"}');
    expect(sessionStorage.getItem("cub2d-teacher")).toBe('{"token":"y"}');
  });

  it("copies projects from the old IndexedDB", async () => {
    const project = makeProject([], { title: "Legacy work" });
    const legacy = await openDB("cuboro", 1, {
      upgrade(db) {
        const projects = db.createObjectStore("projects", { keyPath: "id" });
        projects.createIndex("by-updated", "updatedAt");
        db.createObjectStore("lessons");
        db.createObjectStore("settings");
        db.createObjectStore("syncQueue");
        db.createObjectStore("meta");
      },
    });
    await legacy.put("projects", project);
    legacy.close();

    const db = await openDb("cub2d-migration-test");
    const restored = await db.get("projects", project.id);
    expect(restored?.title).toBe("Legacy work");
    db.close();
    await deleteDatabase("cub2d-migration-test");
  });
});
