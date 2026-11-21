import { describe, it, expect, beforeEach } from "vitest";
import { openDb } from "../../src/storage/db";
import { createProjectRepo } from "../../src/storage/projectRepo";
import { makeProject } from "../fixtures";

describe("ProjectRepo", () => {
  let repo: ReturnType<typeof createProjectRepo>;
  beforeEach(async () => {
    const db = await openDb("test-" + crypto.randomUUID());
    repo = createProjectRepo(db);
  });
  it("saves, lists, gets, and deletes a project", async () => {
    const p = makeProject([]);
    await repo.save(p);
    expect(await repo.list()).toHaveLength(1);
    expect((await repo.get(p.id))?.title).toBe("Тест");
    await repo.delete(p.id);
    expect(await repo.get(p.id)).toBeUndefined();
  });
});
