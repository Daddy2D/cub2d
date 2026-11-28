import { describe, it, expect } from "vitest";
import { createMemoryDb } from "../../src/storage/memoryDb";
import { createProjectRepo } from "../../src/storage/projectRepo";
import { makeProject } from "../fixtures";

describe("память вместо IndexedDB (режим file://)", () => {
  it("сохраняет работу и возвращает её в списке", async () => {
    const repo = createProjectRepo(createMemoryDb());
    const project = makeProject([], { title: "Схема урока" });

    await repo.save(project);

    const list = await repo.list();
    expect(list).toHaveLength(1);
    expect(list[0]?.title).toBe("Схема урока");
  });

  it("отдаёт работу по идентификатору", async () => {
    const repo = createProjectRepo(createMemoryDb());
    const project = makeProject([], { id: "p2", title: "Мост" });

    await repo.save(project);

    const loaded = await repo.get("p2");
    expect(loaded?.id).toBe("p2");
    expect(loaded?.title).toBe("Мост");
  });

  it("перезапись не создаёт дубль", async () => {
    const repo = createProjectRepo(createMemoryDb());
    const project = makeProject([], { title: "Первая версия" });

    await repo.save(project);
    await repo.save({ ...project, title: "Вторая версия" });

    const list = await repo.list();
    expect(list).toHaveLength(1);
    expect(list[0]?.title).toBe("Вторая версия");
  });

  it("удаляет работу", async () => {
    const repo = createProjectRepo(createMemoryDb());
    const project = makeProject([]);

    await repo.save(project);
    await repo.delete(project.id);

    expect(await repo.list()).toHaveLength(0);
    expect(await repo.get(project.id)).toBeUndefined();
  });

  it("пустое хранилище отдаёт пустой список", async () => {
    const repo = createProjectRepo(createMemoryDb());
    expect(await repo.list()).toEqual([]);
  });

  it("обновляет дату изменения при сохранении", async () => {
    const repo = createProjectRepo(createMemoryDb());
    const project = makeProject([], { updatedAt: "2020-01-01T00:00:00.000Z" });

    await repo.save(project);

    const loaded = await repo.get(project.id);
    expect(loaded?.updatedAt).not.toBe("2020-01-01T00:00:00.000Z");
  });

  it("сортирует список по дате изменения, новые сверху", async () => {
    const db = createMemoryDb();

    // Кладём напрямую: репозиторий при сохранении проставляет текущую дату.
    await db.put("projects", makeProject([], { id: "old", title: "Старая", updatedAt: "2020-01-01T00:00:00.000Z" }));
    await db.put("projects", makeProject([], { id: "new", title: "Новая", updatedAt: "2026-01-01T00:00:00.000Z" }));

    const list = await createProjectRepo(db).list();
    expect(list.map((p) => p.id)).toEqual(["new", "old"]);
  });
});
