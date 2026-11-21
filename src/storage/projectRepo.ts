import type { Project } from "../../shared/schema";
import type { CuboroDatabase, ProjectSummary } from "./db";

export interface ProjectRepo {
  list(): Promise<ProjectSummary[]>;
  get(id: string): Promise<Project | undefined>;
  save(project: Project): Promise<void>;
  delete(id: string): Promise<void>;
}

export function createProjectRepo(db: CuboroDatabase): ProjectRepo {
  return {
    async list() {
      const projects = await db.getAll("projects");
      return projects
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .map((project) => ({
          id: project.id,
          title: project.title,
          authors: project.authors,
          updatedAt: project.updatedAt,
          revision: project.revision,
        }));
    },
    async get(id) {
      return db.get("projects", id);
    },
    async save(project) {
      const updated = { ...project, updatedAt: new Date().toISOString() };
      await db.put("projects", updated);
    },
    async delete(id) {
      await db.delete("projects", id);
    },
  };
}
