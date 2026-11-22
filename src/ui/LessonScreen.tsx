import { useEffect, useState } from "react";
import type { Grid, Lesson, Project, ProjectSummary, SetProfile } from "../../shared/schema";
import type { CreateLessonInput, SyncClient } from "../sync/client";

export interface LessonScreenProps {
  client: SyncClient;
  onJoined: (lesson: Lesson, token: string, projectId: string, name?: string) => void;
  onOpenProject?: (project: Project) => void;
}

const today = (): string => new Date().toISOString().slice(0, 10);

interface SavedTeacher {
  token: string;
  code?: string;
}

const loadTeacher = (): SavedTeacher | null => {
  try {
    const raw = sessionStorage.getItem("cuboro-teacher");
    return raw ? (JSON.parse(raw) as SavedTeacher) : null;
  } catch {
    return null;
  }
};

const saveTeacher = (value: SavedTeacher | null): void => {
  try {
    if (value) sessionStorage.setItem("cuboro-teacher", JSON.stringify(value));
    else sessionStorage.removeItem("cuboro-teacher");
  } catch {
    // ignore unavailable session storage
  }
};

export function LessonScreen({ client, onJoined, onOpenProject }: LessonScreenProps) {
  const [tab, setTab] = useState<"student" | "teacher">("student");
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [password, setPassword] = useState("");
  const [teacherToken, setTeacherToken] = useState<string | null>(() => loadTeacher()?.token ?? null);
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(today());
  const [setProfile, setSetProfile] = useState<SetProfile>("standard54");
  const [gridKey, setGridKey] = useState("11x8");
  const [createdCode, setCreatedCode] = useState<string | null>(() => loadTeacher()?.code ?? null);
  const [openCode, setOpenCode] = useState(() => loadTeacher()?.code ?? "");
  const [projects, setProjects] = useState<ProjectSummary[]>([]);

  const join = async () => {
    setLoading(true);
    setMessage(null);
    try {
      await client.getLesson(code.trim().toUpperCase());
      const result = await client.join(code.trim().toUpperCase(), name.trim());
      onJoined(result.lesson, result.token, result.projectId, name.trim());
    } catch {
      setMessage("Сервер недоступен, можно работать локально");
    } finally {
      setLoading(false);
    }
  };

  const loginTeacher = async () => {
    setLoading(true);
    setMessage(null);
    try {
      const token = await client.teacherLogin(password);
      setTeacherToken(token);
      saveTeacher({ token, code: createdCode ?? undefined });
      if (createdCode) await loadProjects(createdCode, token);
      setMessage("Вход выполнен");
    } catch {
      setMessage("Не удалось войти. Проверьте пароль и сервер.");
    } finally {
      setLoading(false);
    }
  };

  const setupTeacher = async () => {
    setLoading(true);
    setMessage(null);
    try {
      await client.teacherSetup(password);
      setMessage("Учитель создан, теперь войдите");
    } catch {
      setMessage("Не удалось создать учителя");
    } finally {
      setLoading(false);
    }
  };

  const loadProjects = async (lessonCode: string, token: string) => {
    try {
      setProjects(await client.listProjects(lessonCode, token));
    } catch {
      setMessage("Не удалось загрузить работы");
    }
  };

  const openProject = async (id: string) => {
    if (!teacherToken || !onOpenProject) return;
    try {
      const result = await client.getProject(id, teacherToken);
      onOpenProject(result.project);
    } catch {
      setMessage("Не удалось открыть работу");
    }
  };

  useEffect(() => {
    if (teacherToken && createdCode) void loadProjects(createdCode, teacherToken);
    // Restore the teacher session once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const createLesson = async () => {
    if (!teacherToken) return;
    setLoading(true);
    setMessage(null);
    const grid: Grid =
      gridKey === "6x6"
        ? { cols: 6, rows: 6 }
        : gridKey === "8x8"
          ? { cols: 8, rows: 8 }
          : gridKey === "11x15"
            ? { cols: 11, rows: 15 }
            : gridKey === "5x8"
              ? { cols: 5, rows: 8 }
              : { cols: 11, rows: 8 };
    const input: CreateLessonInput = { title, date, setProfile, grid };
    try {
      const lesson = await client.createLesson(input, teacherToken);
      setCreatedCode(lesson.code);
      setOpenCode(lesson.code);
      saveTeacher({ token: teacherToken, code: lesson.code });
      await loadProjects(lesson.code, teacherToken);
    } catch {
      setMessage("Не удалось создать урок");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="lesson-screen">
      <h1>CUBORO · урок</h1>
      <div className="lesson-tabs">
        <button type="button" className={tab === "student" ? "active" : ""} onClick={() => setTab("student")}>
          Ученик
        </button>
        <button type="button" className={tab === "teacher" ? "active" : ""} onClick={() => setTab("teacher")}>
          Учитель
        </button>
      </div>

      {tab === "student" ? (
        <form
          className="welcome-form"
          onSubmit={(event) => {
            event.preventDefault();
            void join();
          }}
        >
          <label>
            Код урока
            <input value={code} onChange={(event) => setCode(event.target.value)} placeholder="ABC123" />
          </label>
          <label>
            Имя
            <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Команда" />
          </label>
          <button type="submit" disabled={loading || !code.trim() || !name.trim()}>
            Войти
          </button>
        </form>
      ) : (
        <section className="welcome-form">
          <label>
            Пароль учителя
            <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} />
          </label>
          <div className="lesson-row">
            <button type="button" onClick={() => void loginTeacher()} disabled={loading || password.length < 8}>
              Войти
            </button>
            <button type="button" onClick={() => void setupTeacher()} disabled={loading || password.length < 8}>
              Создать учителя
            </button>
          </div>

          {teacherToken ? (
            <>
              <label>
                Код урока
                <input value={openCode} onChange={(event) => setOpenCode(event.target.value.toUpperCase())} />
              </label>
              <button
                type="button"
                onClick={() => {
                  const code = openCode.trim().toUpperCase();
                  setCreatedCode(code);
                  saveTeacher({ token: teacherToken, code });
                  void loadProjects(code, teacherToken);
                }}
                disabled={!openCode.trim()}
              >
                Открыть урок
              </button>

              <h2>Новый урок</h2>
              <label>
                Название урока
                <input value={title} onChange={(event) => setTitle(event.target.value)} />
              </label>
              <label>
                Дата
                <input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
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
                  <option value="6x6">6 × 6</option>
                  <option value="8x8">8 × 8</option>
                  <option value="11x8">11 × 8</option>
                  <option value="11x15">11 × 15</option>
                  <option value="5x8">5 × 8</option>
                </select>
              </label>
              <button type="button" onClick={() => void createLesson()} disabled={loading || !title.trim()}>
                Создать урок
              </button>
              {createdCode ? <p className="lesson-code">Код урока: {createdCode}</p> : null}
              {createdCode ? (
                <div>
                  <div className="lesson-row">
                    <h2>Работы</h2>
                    <button
                      type="button"
                      onClick={() => createdCode && teacherToken && void loadProjects(createdCode, teacherToken)}
                    >
                      Обновить
                    </button>
                  </div>
                  {projects.length === 0 ? <p className="muted">Пока нет работ</p> : null}
                  {projects.map((project) => (
                    <div key={project.id} className="project-row">
                      <span>{project.title || "Без названия"}</span>
                      <span className="muted">{project.authors || "—"}</span>
                      <button type="button" onClick={() => void openProject(project.id)} disabled={!onOpenProject}>
                        Открыть
                      </button>
                    </div>
                  ))}
                </div>
              ) : null}
            </>
          ) : null}
        </section>
      )}

      {message ? <p className="muted">{message}</p> : null}
    </main>
  );
}
