import type { Cell, CubeTypeId, Grid, Placement, Project, Rotation, Side } from "../../shared/schema";
import { newId } from "./id";
import { applyResize } from "./sheet";

export interface EditorState {
  project: Project;
  selectedType: CubeTypeId;
  tool: "select" | "erase" | "start";
  currentLevel: number;
  maxLevel: number;
  selectedId: string | null;
  history: Project[];
  future: Project[];
  notice: string | null;
}

export type EditorAction =
  | { type: "place"; cell: Cell; cubeType: CubeTypeId; id?: string }
  | { type: "select"; id: string | null }
  | { type: "erase"; id: string }
  | { type: "move"; id: string; cell: Cell }
  | { type: "rotate"; id: string; delta: 90 | -90 }
  | { type: "flip"; id: string }
  | { type: "setStart"; placementId: string; side: Side }
  | { type: "clearStart" }
  | { type: "setLevel"; level: number }
  | { type: "addLevel" }
  | { type: "removeLevel" }
  | { type: "setTool"; tool: EditorState["tool"] }
  | { type: "setType"; cubeType: CubeTypeId }
  | { type: "setRevision"; revision: number }
  | { type: "setTitle"; title: string }
  | { type: "resizeSheet"; grid: Grid }
  | { type: "undo" }
  | { type: "redo" }
  | { type: "replaceProject"; project: Project };

const maxLevelOf = (project: Project): number =>
  Math.max(1, ...project.placements.map((p) => p.cell.level));

export function createEditorState(project: Project): EditorState {
  const maxLevel = maxLevelOf(project);
  return {
    project,
    selectedType: 2,
    tool: "select",
    currentLevel: maxLevel,
    maxLevel,
    selectedId: null,
    history: [],
    future: [],
    notice: null,
  };
}

const sameCell = (a: Cell, b: Cell): boolean =>
  a.col === b.col && a.row === b.row && a.level === b.level;

const touched = (project: Project): Project => ({
  ...project,
  updatedAt: new Date().toISOString(),
});

const commit = (
  state: EditorState,
  project: Project,
  selectedId: string | null = state.selectedId,
  notice: string | null = null,
): EditorState => ({
  ...state,
  project: touched(project),
  selectedId,
  notice,
  history: [...state.history, state.project].slice(-50),
  future: [],
});

const clampLevel = (level: number, maxLevel: number): number =>
  Math.min(maxLevel, Math.max(1, level));

export function editorReducer(state: EditorState, action: EditorAction): EditorState {
  switch (action.type) {
    case "place": {
      if (
        action.cell.col < 1 ||
        action.cell.col > state.project.grid.cols ||
        action.cell.row < 1 ||
        action.cell.row > state.project.grid.rows ||
        action.cell.level < 1 ||
        action.cell.level > state.maxLevel
      ) {
        return { ...state, notice: "Клетка вне сетки или уровня" };
      }
      const existing = state.project.placements.find((p) => sameCell(p.cell, action.cell));
      if (existing) return { ...state, selectedId: existing.id, notice: null };
      const placement: Placement = {
        id: action.id ?? newId(),
        type: action.cubeType,
        cell: action.cell,
        rotation: 0,
        flipped: false,
      };
      const project = { ...state.project, placements: [...state.project.placements, placement] };
      return {
        ...commit(state, project, placement.id),
        currentLevel: action.cell.level,
        maxLevel: Math.max(state.maxLevel, action.cell.level),
      };
    }
    case "select":
      return { ...state, selectedId: action.id, notice: null };
    case "erase": {
      const target = state.project.placements.find((p) => p.id === action.id);
      if (!target) return state;
      const project = {
        ...state.project,
        placements: state.project.placements.filter((p) => p.id !== action.id),
        start: state.project.start?.placementId === action.id ? null : state.project.start,
      };
      return commit(state, project, null);
    }
    case "move": {
      const target = state.project.placements.find((p) => p.id === action.id);
      if (!target) return state;
      if (
        action.cell.col < 1 ||
        action.cell.col > state.project.grid.cols ||
        action.cell.row < 1 ||
        action.cell.row > state.project.grid.rows ||
        action.cell.level < 1 ||
        action.cell.level > state.maxLevel
      ) {
        return { ...state, notice: "Клетка вне сетки или уровня" };
      }
      if (state.project.placements.some((p) => p.id !== action.id && sameCell(p.cell, action.cell))) {
        return { ...state, notice: "Клетка занята" };
      }
      const project = {
        ...state.project,
        placements: state.project.placements.map((p) => (p.id === action.id ? { ...p, cell: action.cell } : p)),
      };
      return {
        ...commit(state, project, action.id),
        currentLevel: action.cell.level,
        maxLevel: Math.max(state.maxLevel, action.cell.level),
      };
    }
    case "rotate": {
      const target = state.project.placements.find((p) => p.id === action.id);
      if (!target) return state;
      const rotation = (((target.rotation + action.delta) % 360) + 360) % 360 as Rotation;
      const project = {
        ...state.project,
        placements: state.project.placements.map((p) => (p.id === action.id ? { ...p, rotation } : p)),
      };
      return commit(state, project, action.id);
    }
    case "flip": {
      const target = state.project.placements.find((p) => p.id === action.id);
      if (!target) return state;
      const project = {
        ...state.project,
        placements: state.project.placements.map((p) =>
          p.id === action.id ? { ...p, flipped: !p.flipped } : p,
        ),
      };
      return commit(state, project, action.id);
    }
    case "setStart": {
      const target = state.project.placements.find((p) => p.id === action.placementId);
      if (!target) return { ...state, notice: "Кубик не найден" };
      if (target.type !== 11 && target.type !== 12) {
        return { ...state, notice: "Старт ставится только на кубик 11 или 12" };
      }
      if (target.flipped) {
        return { ...state, notice: "Перевёрнутый кубик 11/12 не может быть стартом" };
      }
      const project = { ...state.project, start: { placementId: action.placementId, side: action.side } };
      return commit(state, project, action.placementId);
    }
    case "clearStart": {
      if (!state.project.start) return state;
      return commit(state, { ...state.project, start: null });
    }
    case "setLevel":
      return { ...state, currentLevel: clampLevel(action.level, state.maxLevel) };
    case "addLevel": {
      if (state.maxLevel >= 6) return { ...state, notice: "Больше 6 уровней нельзя" };
      const maxLevel = state.maxLevel + 1;
      return { ...state, maxLevel, currentLevel: maxLevel };
    }
    case "removeLevel": {
      if (state.maxLevel <= 1) return state;
      if (state.project.placements.some((p) => p.cell.level >= state.maxLevel)) {
        return { ...state, notice: "Сначала уберите кубики с верхнего уровня" };
      }
      const maxLevel = state.maxLevel - 1;
      return { ...state, maxLevel, currentLevel: clampLevel(state.currentLevel, maxLevel) };
    }
    case "setTool":
      return { ...state, tool: action.tool, notice: null };
    case "setType":
      return { ...state, selectedType: action.cubeType, tool: "select" };
    case "setRevision":
      return { ...state, project: { ...state.project, revision: action.revision } };
    case "setTitle":
      return commit(state, { ...state.project, title: action.title });
    case "resizeSheet": {
      try {
        return commit(state, applyResize(state.project, action.grid));
      } catch {
        return { ...state, notice: "Сначала перенесите кубики за границы листа" };
      }
    }
    case "undo": {
      const previous = state.history[state.history.length - 1];
      if (!previous) return state;
      const maxLevel = Math.max(state.maxLevel, maxLevelOf(previous));
      return {
        ...state,
        project: previous,
        history: state.history.slice(0, -1),
        future: [state.project, ...state.future],
        selectedId: previous.placements.some((p) => p.id === state.selectedId) ? state.selectedId : null,
        maxLevel,
        currentLevel: clampLevel(state.currentLevel, maxLevel),
        notice: null,
      };
    }
    case "redo": {
      const next = state.future[0];
      if (!next) return state;
      const maxLevel = Math.max(state.maxLevel, maxLevelOf(next));
      return {
        ...state,
        project: next,
        history: [...state.history, state.project].slice(-50),
        future: state.future.slice(1),
        selectedId: next.placements.some((p) => p.id === state.selectedId) ? state.selectedId : null,
        maxLevel,
        currentLevel: clampLevel(state.currentLevel, maxLevel),
        notice: null,
      };
    }
    case "replaceProject":
      return createEditorState(action.project);
  }
}
