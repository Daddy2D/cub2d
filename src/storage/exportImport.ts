import type { Project } from "../../shared/schema";
import { ProjectSchema } from "../../shared/schema";

export const WORKS_ARCHIVE_KIND = "cuboro-works";

export function exportProject(project: Project): Blob {
  return new Blob([JSON.stringify(project, null, 2)], { type: "application/json" });
}

export function exportWorks(projects: Project[]): Blob {
  return new Blob(
    [
      JSON.stringify(
        {
          kind: WORKS_ARCHIVE_KIND,
          version: 1,
          exportedAt: new Date().toISOString(),
          projects,
        },
        null,
        2,
      ),
    ],
    { type: "application/json" },
  );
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

export function importWorks(text: string): Project[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("Некорректный файл работ");
  }

  let items: unknown[];
  if (Array.isArray(parsed)) {
    items = parsed;
  } else if (
    parsed &&
    typeof parsed === "object" &&
    (parsed as { kind?: unknown }).kind === WORKS_ARCHIVE_KIND &&
    Array.isArray((parsed as { projects?: unknown }).projects)
  ) {
    items = (parsed as { projects: unknown[] }).projects;
  } else {
    items = [parsed];
  }

  if (items.length === 0) throw new Error("В файле нет работ");
  try {
    return items.map((item) => ProjectSchema.parse(item));
  } catch {
    throw new Error("Некорректный файл работ");
  }
}
