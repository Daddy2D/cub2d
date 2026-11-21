import type { Project } from "../../shared/schema";
import { ProjectSchema } from "../../shared/schema";

export function exportProject(project: Project): Blob {
  return new Blob([JSON.stringify(project, null, 2)], { type: "application/json" });
}

export function importProject(text: string): Project {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("Некорректный файл проекта");
  }
  try {
    return ProjectSchema.parse(parsed);
  } catch {
    throw new Error("Некорректный файл проекта");
  }
}
