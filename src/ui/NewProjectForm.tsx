import { useState } from "react";
import type { Grid, Project, SetProfile } from "../../shared/schema";
import { newId } from "../domain/id";

export interface NewProjectFormProps {
  onCreate: (project: Project) => void;
}

const today = (): string => new Date().toISOString().slice(0, 10);

const PRESETS: Record<string, Grid> = {
  "6x6": { cols: 6, rows: 6 },
  "8x8": { cols: 8, rows: 8 },
  "11x8": { cols: 11, rows: 8 },
  "11x15": { cols: 11, rows: 15 },
};

export function NewProjectForm({ onCreate }: NewProjectFormProps) {
  const [title, setTitle] = useState("");
  const [authors, setAuthors] = useState("");
  const [setProfile, setSetProfile] = useState<SetProfile>("standard54");
  const [preset, setPreset] = useState("8x8");
  const [cols, setCols] = useState(8);
  const [rows, setRows] = useState(8);

  const choosePreset = (key: string) => {
    setPreset(key);
    const grid = PRESETS[key];
    if (grid) {
      setCols(grid.cols);
      setRows(grid.rows);
    }
  };

  const changeGrid = (nextCols: number, nextRows: number) => {
    setCols(nextCols);
    setRows(nextRows);
    const match = Object.entries(PRESETS).find(
      ([, grid]) => grid.cols === nextCols && grid.rows === nextRows,
    );
    setPreset(match ? match[0] : "custom");
  };

  return (
    <form
      className="welcome-form"
      onSubmit={(event) => {
        event.preventDefault();
        const grid: Grid = {
          cols: Math.min(11, Math.max(3, cols)),
          rows: Math.min(15, Math.max(3, rows)),
        };
        onCreate({
          schemaVersion: 1,
          id: newId(),
          title: title.trim() || "Работа",
          authors: authors.trim(),
          date: today(),
          setProfile,
          grid,
          placements: [],
          start: null,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          revision: 0,
        });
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
        Размер листа
        <select value={preset} onChange={(event) => choosePreset(event.target.value)}>
          <option value="6x6">6 × 6</option>
          <option value="8x8">8 × 8</option>
          <option value="11x8">11 × 8</option>
          <option value="11x15">11 × 15</option>
          <option value="custom">Свой размер</option>
        </select>
      </label>
      <label>
        Колонки
        <input
          type="number"
          min={3}
          max={11}
          value={cols}
          onChange={(event) => changeGrid(Number(event.target.value) || 3, rows)}
        />
      </label>
      <label>
        Ряды
        <input
          type="number"
          min={3}
          max={15}
          value={rows}
          onChange={(event) => changeGrid(cols, Number(event.target.value) || 3)}
        />
      </label>
      <button type="submit">Создать работу</button>
    </form>
  );
}
