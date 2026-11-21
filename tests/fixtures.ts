import type { Placement, Project } from "../shared/schema";
import { ProjectSchema } from "../shared/schema";

export function makeProject(placements: Placement[], overrides: Partial<Project> = {}): Project {
  return ProjectSchema.parse({
    schemaVersion: 1,
    id: "p1",
    title: "Тест",
    authors: "Аня",
    date: "2026-11-22",
    setProfile: "standard54",
    grid: { cols: 11, rows: 8 },
    placements,
    start: null,
    createdAt: "2026-11-22T10:00:00.000Z",
    updatedAt: "2026-11-22T10:00:00.000Z",
    revision: 0,
    ...overrides,
  });
}
