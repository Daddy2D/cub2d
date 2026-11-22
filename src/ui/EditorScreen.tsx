import { useEffect, useMemo, useReducer, useRef, useState } from "react";
import type { Cell, Placement, Project, Side } from "../../shared/schema";
import { createEditorState, editorReducer } from "../domain/editor";
import { evaluate } from "../domain/evaluate";
import { usage as inventoryUsage } from "../domain/inventory";
import { chooseForm, type PrintOptions } from "../print/layout";
import { PrintView } from "../print/PrintView";
import { LevelCanvas } from "../render2d/LevelCanvas";
import { CuboroScene } from "../render3d/CuboroScene";
import { exportProject, importProject } from "../storage/exportImport";
import type { SyncClient } from "../sync/client";
import type { SyncQueue } from "../sync/queue";
import { SyncPanel } from "./SyncPanel";
import { Workspace } from "./Workspace";
import { Inspector } from "./Inspector";
import { LevelBar } from "./LevelBar";
import { Palette } from "./Palette";
import { Toolbar } from "./Toolbar";
import { useAutosave } from "./useAutosave";
import { Warnings } from "./Warnings";

export interface EditorScreenProps {
  initialProject: Project;
  save: (project: Project) => Promise<void>;
  sync?: { client: Pick<SyncClient, "upload" | "getProject">; token: string; queue: SyncQueue };
}

const placementAt = (placements: Placement[], cell: Cell): Placement | undefined =>
  placements.find(
    (p) => p.cell.col === cell.col && p.cell.row === cell.row && p.cell.level === cell.level,
  );

export function EditorScreen({ initialProject, save, sync }: EditorScreenProps) {
  const [state, dispatch] = useReducer(editorReducer, initialProject, createEditorState);
  const [showUpper, setShowUpper] = useState(false);
  const [view, setView] = useState<"editor" | "print" | "3d">("editor");
  const [viewMode, setViewMode] = useState<"stacked" | "side">("stacked");
  const [zoom, setZoom] = useState(1);
  const [printOptions, setPrintOptions] = useState<PrintOptions>({
    form: chooseForm(initialProject),
    color: true,
    includeCheck: false,
  });
  const [webglError, setWebglError] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [importError, setImportError] = useState<string | null>(null);
  const sceneRef = useRef<CuboroScene | null>(null);
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const queuedSignatureRef = useRef<string | null>(null);
  const evaluation = useMemo(() => evaluate(state.project), [state.project]);
  const autosave = useAutosave(state.project, save);
  const selected = state.project.placements.find((p) => p.id === state.selectedId) ?? null;
  const usage = inventoryUsage(state.project);

  useEffect(() => {
    if (view !== "3d" || !canvasRef.current) return;
    const scene = new CuboroScene(canvasRef.current, state.project, evaluation.route);
    sceneRef.current = scene;
    setWebglError(!scene.available);
    return () => {
      scene.dispose();
      sceneRef.current = null;
    };
    // The scene is recreated only when entering the 3D view; project changes use rebuild.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view]);

  useEffect(() => {
    if (view === "3d") sceneRef.current?.rebuild(state.project, evaluation.route);
  }, [view, state.project, evaluation.route]);

  useEffect(() => {
    if (!sync) return;
    const signature = JSON.stringify({
      ...state.project,
      revision: 0,
      updatedAt: "",
    });
    if (queuedSignatureRef.current === signature) return;
    queuedSignatureRef.current = signature;
    sync.queue.enqueue(state.project);
  }, [state.project, sync]);
  const onCellClick = (cell: Cell) => {
    const existing = placementAt(state.project.placements, cell);
    if (state.tool === "erase") {
      if (existing) dispatch({ type: "erase", id: existing.id });
      return;
    }
    if (state.tool === "start") {
      if (existing && (existing.type === 11 || existing.type === 12)) {
        dispatch({ type: "setStart", placementId: existing.id, side: "W" });
      } else if (existing) {
        dispatch({ type: "setStart", placementId: existing.id, side: "W" });
      }
      return;
    }
    if (existing) {
      dispatch({ type: "select", id: existing.id });
      return;
    }
    dispatch({ type: "place", cell, cubeType: state.selectedType });
  };

  const onStart = () => {
    if (selected && (selected.type === 11 || selected.type === 12)) {
      dispatch({ type: "setStart", placementId: selected.id, side: "W" });
      return;
    }
    dispatch({ type: "setTool", tool: "start" });
  };

  const onSetStart = (side: Side) => {
    if (selected && (selected.type === 11 || selected.type === 12)) {
      dispatch({ type: "setStart", placementId: selected.id, side });
    }
  };

  const onFocus = (cell: Cell) => {
    dispatch({ type: "setLevel", level: cell.level });
    const target = placementAt(state.project.placements, cell);
    if (target) dispatch({ type: "select", id: target.id });
  };

  const onExport = () => {
    const url = URL.createObjectURL(exportProject(state.project));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `cuboro-${state.project.title || "project"}.cuboro.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const onImport = () => {
    fileInputRef.current?.click();
  };

  const onImportFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const project = importProject(await file.text());
      dispatch({ type: "replaceProject", project });
      setImportError(null);
    } catch {
      setImportError("Некорректный файл проекта");
    }
  };

  const statusLabel = evaluation.status === "working" ? "Работает" : "Не работает";
  const noFinish = Boolean(state.project.start) && !evaluation.route.finish;

  if (view === "print") {
    return (
      <div className="print-screen">
        <div className="print-toolbar no-print">
          <button type="button" onClick={() => setView("editor")}>
            Назад
          </button>
          <label>
            Бланк
            <select
              value={printOptions.form}
              onChange={(event) =>
                setPrintOptions((options) => ({ ...options, form: Number(event.target.value) as PrintOptions["form"] }))
              }
            >
              <option value={1}>1</option>
              <option value={2}>2</option>
              <option value={4}>4</option>
            </select>
          </label>
          <label>
            <input
              type="checkbox"
              checked={printOptions.color}
              onChange={(event) => setPrintOptions((options) => ({ ...options, color: event.target.checked }))}
            />
            Цвет
          </label>
          <label>
            <input
              type="checkbox"
              checked={printOptions.includeCheck}
              onChange={(event) => setPrintOptions((options) => ({ ...options, includeCheck: event.target.checked }))}
            />
            Печатать проверку
          </label>
        </div>
        <PrintView
          project={state.project}
          route={evaluation.route}
          options={printOptions}
          evaluation={evaluation}
          onPrint={() => window.print()}
        />
      </div>
    );
  }

  if (view === "3d") {
    return (
      <div className="view3d-shell">
        <div className="print-toolbar no-print">
          <button type="button" onClick={() => setView("editor")}>
            Назад
          </button>
          <button type="button" onClick={() => sceneRef.current?.play()}>
            Играть
          </button>
          <button type="button" onClick={() => sceneRef.current?.pause()}>
            Пауза
          </button>
          <button type="button" onClick={() => sceneRef.current?.restart()}>
            Сначала
          </button>
          <label>
            Скорость
            <select
              value={speed}
              onChange={(event) => {
                const value = Number(event.target.value);
                setSpeed(value);
                sceneRef.current?.setSpeed(value);
              }}
            >
              <option value={0.5}>0.5×</option>
              <option value={1}>1×</option>
              <option value={2}>2×</option>
            </select>
          </label>
        </div>
        {webglError ? (
          <div className="webgl-fallback">3D недоступен, схема работает.</div>
        ) : (
          <div ref={canvasRef} className="view3d-canvas" data-testid="view3d-canvas" />
        )}
      </div>
    );
  }

  return (
    <div className="editor-shell">
      <header className="editor-header">
        <h1>{state.project.title || "CUBORO"}</h1>
        <span data-testid="workspace-status" className={`status ${evaluation.status}`}>
          {statusLabel}
        </span>
      </header>

      {sync ? (
        <SyncPanel
          queue={sync.queue}
          client={sync.client}
          token={sync.token}
          onUploaded={(revision) => dispatch({ type: "setRevision", revision })}
          onServerProject={(project, revision) => {
            queuedSignatureRef.current = JSON.stringify({ ...project, revision: 0, updatedAt: "" });
            dispatch({ type: "replaceProject", project: { ...project, revision } });
          }}
        />
      ) : null}

      <Toolbar
        tool={state.tool}
        canUndo={state.history.length > 0}
        canRedo={state.future.length > 0}
        autosave={autosave}
        onUndo={() => dispatch({ type: "undo" })}
        onRedo={() => dispatch({ type: "redo" })}
        onTool={(tool) => dispatch({ type: "setTool", tool })}
        onStart={onStart}
        onRotate={() => {
          if (selected) dispatch({ type: "rotate", id: selected.id, delta: 90 });
        }}
        onFlip={() => {
          if (selected) dispatch({ type: "flip", id: selected.id });
        }}
        onDelete={() => {
          if (selected) dispatch({ type: "erase", id: selected.id });
        }}
        onPrint={() => setView("print")}
        on3D={() => setView("3d")}
        onExport={onExport}
        onImport={onImport}
      />

      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={(event) => {
          void onImportFile(event.target.files?.[0]);
          event.target.value = "";
        }}
      />

      <div className="editor-body">
        <Palette
          usage={usage}
          selectedType={state.selectedType}
          setProfile={state.project.setProfile}
          onSelect={(type) => dispatch({ type: "setType", cubeType: type })}
        />
        <main className="canvas-wrap">
          <Workspace
            project={state.project}
            route={evaluation.route}
            selectedId={state.selectedId}
            level={state.currentLevel}
            maxLevel={state.maxLevel}
            mode={viewMode}
            zoom={zoom}
            onMode={setViewMode}
            onZoom={setZoom}
            onCellClick={onCellClick}
            onLevel={(level) => dispatch({ type: "setLevel", level })}
          />
        </main>
        <Inspector
          evaluation={evaluation}
          selected={selected}
          onSetStart={onSetStart}
          onClearStart={() => dispatch({ type: "clearStart" })}
        />
      </div>

      <LevelBar
        currentLevel={state.currentLevel}
        maxLevel={state.maxLevel}
        showUpper={showUpper}
        onSelect={(level) => dispatch({ type: "setLevel", level })}
        onAdd={() => dispatch({ type: "addLevel" })}
        onRemove={() => dispatch({ type: "removeLevel" })}
        onToggleUpper={() => setShowUpper((value) => !value)}
      />

      <Warnings errors={evaluation.errors} noFinish={noFinish} onFocus={onFocus} />

      {state.notice ? <div className="notice">{state.notice}</div> : null}
      {importError ? <div className="notice">{importError}</div> : null}
    </div>
  );
}
