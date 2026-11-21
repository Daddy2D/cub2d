import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Grid, Project, SetProfile } from "../shared/schema";
import { EditorScreen } from "./ui/EditorScreen";
import { LessonScreen } from "./ui/LessonScreen";
import { openDb, type ProjectSummary } from "./storage/db";
import { createProjectRepo, type ProjectRepo } from "./storage/projectRepo";
import { createSyncClient } from "./sync/client";
import { SyncQueue } from "./sync/queue";

const today = (): string => new Date().toISOString().slice(0, 10);

const emptyProject = (title: string, authors: string, setProfile: SetProfile, grid: Grid): Project => ({
  schemaVersion: 1,
  id: crypto.randomUUID(),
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

const loadSession = (): SavedSession | null => {
  try {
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
  const [title, setTitle] = useState("");
  const [authors, setAuthors] = useState("");
  const [setProfile, setSetProfile] = useState<SetProfile>("standard54");
  const [gridKey, setGridKey] = useState("11x8");
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [mode, setMode] = useState<"local" | "lesson">("local");
  const [session, setSession] = useState<SavedSession | null>(() => loadSession());
  const repoRef = useRef<ProjectRepo | null>(null);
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
      />
    );
  }

  const grid: Grid =
    gridKey === "11x15" ? { cols: 11, rows: 15 } : gridKey === "5x8" ? { cols: 5, rows: 8 } : { cols: 11, rows: 8 };

  return (
    <main className="welcome">
      <h1>CUBORO</h1>
      <p className="muted">Схема, проверка маршрута, счёт и печать на уроках.</p>
      <form
        className="welcome-form"
        onSubmit={(event) => {
          event.preventDefault();
          setSession(null);
          saveSession(null);
          setProject(emptyProject(title.trim() || "Работа", authors.trim(), setProfile, grid));
        }}
      >
        <label>
          Заголовок
          <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Название работы" />
        </label>
        <label>
          Имя (имена)
          <input value={authors} onChange={(event) => setAuthors(event.target.value)} placeholder="Команда" />
        </label>
        <label>
          Набор
          <select value={setProfile} onChange={(event) => setSetProfile(event.target.value as SetProfile)}>
            <option value="standard54">Standard 54</option>
            <option value="standard50">Standard 50</option>
          </select>
        </label>
        <label>
          Сетка
          <select value={gridKey} onChange={(event) => setGridKey(event.target.value)}>
            <option value="11x8">11 × 8 (A–H)</option>
            <option value="11x15">11 × 15 (A–O)</option>
            <option value="5x8">5 × 8 (малая)</option>
          </select>
        </label>
        <button type="submit">Создать работу</button>
        <button type="button" onClick={() => setMode("lesson")}>
          Войти по коду урока
        </button>
      </form>

      {projects.length > 0 ? (
        <section className="project-list">
          <h2>Мои работы</h2>
          {projects.map((item) => (
            <button key={item.id} type="button" className="project-row" onClick={() => void openProject(item.id)}>
              <span>{item.title || "Без названия"}</span>
              <span className="muted">{item.authors || "—"}</span>
            </button>
          ))}
        </section>
      ) : null}
    </main>
  );
}
