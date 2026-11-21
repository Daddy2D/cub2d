import { useCallback, useState } from "react";
import type { Grid, Project, SetProfile } from "../shared/schema";
import { EditorScreen } from "./ui/EditorScreen";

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

export default function App() {
  const [project, setProject] = useState<Project | null>(null);
  const [title, setTitle] = useState("");
  const [authors, setAuthors] = useState("");
  const [setProfile, setSetProfile] = useState<SetProfile>("standard54");
  const [gridKey, setGridKey] = useState("11x8");

  const save = useCallback(async (_project: Project) => {
    // IndexedDB persistence is wired in the storage task.
  }, []);

  if (project) {
    return <EditorScreen initialProject={project} save={save} />;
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
      </form>
    </main>
  );
}
