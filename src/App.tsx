import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Grid, Project, SetProfile } from "../shared/schema";
import { EditorScreen } from "./ui/EditorScreen";
import { LessonScreen } from "./ui/LessonScreen";
import { NewProjectForm } from "./ui/NewProjectForm";
import { newId } from "./domain/id";
import { openDb, type ProjectSummary } from "./storage/db";
import { exportWorks, importWorks } from "./storage/exportImport";
import { createProjectRepo, type ProjectRepo } from "./storage/projectRepo";
import { createSyncClient } from "./sync/client";
import { SyncQueue } from "./sync/queue";

const today = (): string => new Date().toISOString().slice(0, 10);

const emptyProject = (title: string, authors: string, setProfile: SetProfile, grid: Grid): Project => ({
  schemaVersion: 1,
  id: newId(),
  title,
  authors,
  date: today(),
  setProfile,
  grid,
  placements: [],
  start: null,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  revision: 0,
});

interface SavedSession {
  token: string;
  lessonCode: string;
  projectId: string;
}

const standalone = import.meta.env.VITE_STANDALONE === "1";

const loadSession = (): SavedSession | null => {  try {
    const raw = sessionStorage.getItem("cuboro-session");
    return raw ? (JSON.parse(raw) as SavedSession) : null;
  } catch {
    return null;
  }
};

const saveSession = (session: SavedSession | null): void => {
  try {
    if (session) sessionStorage.setItem("cuboro-session", JSON.stringify(session));
    else sessionStorage.removeItem("cuboro-session");
  } catch {
    // Session storage may be unavailable.
  }
};

export default function App() {
  const [project, setProject] = useState<Project | null>(null);
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<ProjectSummary | null>(null);
  const [archiveError, setArchiveError] = useState<string | null>(null);
  const [mode, setMode] = useState<"local" | "lesson">("local");
  const [session, setSession] = useState<SavedSession | null>(() => loadSession());
  const repoRef = useRef<ProjectRepo | null>(null);
  const archiveInputRef = useRef<HTMLInputElement | null>(null);
  const queue = useMemo(
    () => new SyncQueue(session ? `cuboro-sync-queue:${session.projectId}` : undefined),
    [session?.projectId],
  );
  const client = useMemo(() => createSyncClient(window.location.origin), []);
  const sync = useMemo(
    () =>
      session && project?.id === session.projectId
        ? { client, token: session.token, queue }
        : undefined,
    [session, project, client, queue],
  );

  useEffect(() => {
    let cancelled = false;
    openDb()
      .then((db) => {
        if (cancelled) return;
        const repo = createProjectRepo(db);
        repoRef.current = repo;
        return repo.list().then((list) => {
          if (!cancelled) setProjects(list);
        });
      })
      .catch(() => {
        // IndexedDB may be unavailable; the editor still works in memory.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const save = useCallback(async (project: Project) => {
    await repoRef.current?.save(project);
    setProjects((current) => {
      const summary: ProjectSummary = {
        id: project.id,
        title: project.title,
        authors: project.authors,
        updatedAt: new Date().toISOString(),
        revision: project.revision,
      };
      return [summary, ...current.filter((item) => item.id !== project.id)];
    });
  }, []);

  const openProject = async (id: string) => {
    const project = await repoRef.current?.get(id);
    if (project) setProject(project);
  };

  const deleteProject = async (summary: ProjectSummary) => {
    await repoRef.current?.delete(summary.id);
    setProjects((current) => current.filter((item) => item.id !== summary.id));
    setDeleteTarget(null);
    if (project?.id === summary.id) setProject(null);
  };

  const download = (blob: Blob, name: string) => {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = name;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const exportAll = async () => {
    const repo = repoRef.current;
    if (!repo) return;
    const all = (await Promise.all(projects.map((item) => repo.get(item.id)))).filter(
      (item): item is Project => Boolean(item),
    );
    if (all.length === 0) return;
    download(exportWorks(all), `cuboro-works-${today()}.json`);
  };

  const importArchive = async (file: File | undefined) => {
    if (!file) return;
    try {
      const works = importWorks(await file.text());
      for (const work of works) await save(work);
      const list = await repoRef.current?.list();
      if (list) setProjects(list);
      setArchiveError(null);
    } catch {
      setArchiveError("Не удалось прочитать файл работ");
    }
  };

  if (mode === "lesson") {
    return (
      <LessonScreen
        client={client}
        onJoined={(lesson, token, projectId, name) => {
          const next = { token, lessonCode: lesson.code, projectId };
          setSession(next);
          saveSession(next);
          setProject({
            ...emptyProject(lesson.title, name ?? "", lesson.setProfile, lesson.grid),
            id: projectId,
            lessonId: lesson.id,
          });
          setMode("local");
        }}
        onOpenProject={(opened) => {
          const saved = loadSession();
          setSession(saved && saved.projectId === opened.id ? saved : null);
          setProject(opened);
          setMode("local");
        }}
      />
    );
  }

  if (project) {
    return (
      <EditorScreen
        initialProject={project}
        save={save}
        sync={sync}
        onExit={(restore) => {
          setProject(null);
          if (restore) void save(restore);
        }}
      />
    );
  }

  return (
    <main className="welcome">
      <h1>CUBORO</h1>
      <p className="muted">Схема, проверка маршрута, счёт и печать на уроках.</p>
      <NewProjectForm
        onCreate={(created) => {
          setSession(null);
          saveSession(null);
          setProject(created);
        }}
      />
      {!standalone ? (
        <button type="button" onClick={() => setMode("lesson")}>
          Войти по коду урока
        </button>
      ) : null}

      {projects.length > 0 ? (
        <section className="project-list">
          <h2>Мои работы</h2>
          {projects.map((item) => (
            <div key={item.id} className="project-item">
              <button type="button" className="project-open" onClick={() => void openProject(item.id)}>
                <span>{item.title || "Без названия"}</span>
                <span className="muted">{item.authors || "—"}</span>
              </button>
              <button
                type="button"
                className="project-delete"
                aria-label={`Удалить работу ${item.title || "Без названия"}`}
                title="Удалить работу"
                onClick={() => setDeleteTarget(item)}
              >
                ×
              </button>
            </div>
          ))}
        </section>
      ) : null}

      <section className="project-list">
        <h2>Архив работ</h2>
        <p className="muted">
          Для переноса работ на другой ноутбук или сдачи учителю. Файл содержит все работы.
        </p>
        <div className="works-actions">
          <button type="button" onClick={() => void exportAll()} disabled={projects.length === 0}>
            Экспорт всех работ
          </button>
          <button type="button" onClick={() => archiveInputRef.current?.click()}>
            Импорт работ
          </button>
        </div>
        {archiveError ? <p className="dialog-warning">{archiveError}</p> : null}
        <input
          ref={archiveInputRef}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={(event) => {
            void importArchive(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
      </section>

      {deleteTarget ? (
        <div className="dialog-backdrop" role="presentation">
          <section className="dialog" role="dialog" aria-modal="true" aria-label="Удалить работу">
            <h2>Удалить работу?</h2>
            <p>
              «{deleteTarget.title || "Без названия"}» будет удалена с этого устройства. Это действие нельзя отменить.
            </p>
            <div className="dialog-actions">
              <button type="button" onClick={() => setDeleteTarget(null)}>
                Отмена
              </button>
              <button type="button" className="danger" onClick={() => void deleteProject(deleteTarget)}>
                Удалить
              </button>
            </div>
          </section>
        </div>
      ) : null}
    </main>
  );
}
