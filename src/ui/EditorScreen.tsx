import { useEffect, useMemo, useReducer, useRef, useState } from "react";
import type { Cell, Placement, Project } from "../../shared/schema";
import { createEditorState, editorReducer } from "../domain/editor";
import { evaluate } from "../domain/evaluate";
import { usage as inventoryUsage } from "../domain/inventory";
import { startSideFor } from "../domain/orientation";
import { chooseForm, type PrintOptions } from "../print/layout";
import { PrintView } from "../print/PrintView";
import { CuboroScene } from "../render3d/CuboroScene";
import { exportProject, importProject } from "../storage/exportImport";
import type { SyncClient } from "../sync/client";
import type { SyncQueue } from "../sync/queue";
import { SyncPanel } from "./SyncPanel";
import { Workspace } from "./Workspace";
import { CubePanel } from "./CubePanel";
import { EditorToolbar } from "./EditorToolbar";
import { StatusBar } from "./StatusBar";
import { SheetSizeDialog } from "./SheetSizeDialog";
import { usePlayback } from "./usePlayback";
import { useAutosave } from "./useAutosave";
import { Warnings } from "./Warnings";

export interface EditorScreenProps {
  initialProject: Project;
  save: (project: Project) => Promise<void>;
  sync?: { client: Pick<SyncClient, "upload" | "getProject">; token: string; queue: SyncQueue };
  onExit?: (restore?: Project) => void;
}

const placementAt = (placements: Placement[], cell: Cell): Placement | undefined =>
  placements.find(
    (p) => p.cell.col === cell.col && p.cell.row === cell.row && p.cell.level === cell.level,
  );

const loadViewMode = (): "stacked" | "side" => {
  try {
    return localStorage.getItem("cuboro-view") === "side" ? "side" : "stacked";
  } catch {
    return "stacked";
  }
};

const loadZoom = (): number => {
  try {
    return Number(localStorage.getItem("cuboro-zoom")) || 1;
  } catch {
    return 1;
  }
};

export function EditorScreen({ initialProject, save, sync, onExit }: EditorScreenProps) {
  const [state, dispatch] = useReducer(editorReducer, initialProject, createEditorState);
  const [panelCollapsed, setPanelCollapsed] = useState(false);
  const [sizeOpen, setSizeOpen] = useState(false);
  const [exitOpen, setExitOpen] = useState(false);
  const [exitError, setExitError] = useState<string | null>(null);
  const [view, setView] = useState<"editor" | "print" | "3d">("editor");
  const [viewMode, setViewMode] = useState<"stacked" | "side">(loadViewMode);
  const [zoom, setZoom] = useState(loadZoom);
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
  const playback = usePlayback(evaluation.route, state.currentLevel);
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
    try {
      localStorage.setItem("cuboro-view", viewMode);
      localStorage.setItem("cuboro-zoom", String(zoom));
    } catch {
      // Storage may be unavailable; the editor still works.
    }
  }, [viewMode, zoom]);

  useEffect(() => {
    if (view === "3d") sceneRef.current?.rebuild(state.project, evaluation.route);
  }, [view, state.project, evaluation.route]);

  useEffect(() => {
    if (
      playback.state.playing &&
      viewMode === "stacked" &&
      playback.state.t > 0 &&
      playback.state.level &&
      playback.state.level !== state.currentLevel
    ) {
      dispatch({ type: "setLevel", level: playback.state.level });
    }
  }, [playback.state.level, playback.state.t, viewMode, state.currentLevel]);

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
        dispatch({ type: "setStart", placementId: existing.id, side: startSideFor(existing) });
      } else if (existing) {
        dispatch({ type: "setStart", placementId: existing.id, side: startSideFor(existing) });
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
      dispatch({ type: "setStart", placementId: selected.id, side: startSideFor(selected) });
      return;
    }
    dispatch({ type: "setTool", tool: "start" });
  };

  const onSetStart = () => {
    if (selected && (selected.type === 11 || selected.type === 12)) {
      dispatch({ type: "setStart", placementId: selected.id, side: startSideFor(selected) });
    }
  };

  const exitWithSave = async () => {
    try {
      await save(state.project);
      setExitOpen(false);
      onExit?.();
    } catch {
      setExitError("Не удалось сохранить работу. Попробуйте ещё раз.");
    }
  };

  const exitWithoutSave = () => {
    setExitOpen(false);
    onExit?.(initialProject);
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

      <EditorToolbar
        title={state.project.title}
        onTitleChange={(title) => dispatch({ type: "setTitle", title })}
        canUndo={state.history.length > 0}
        canRedo={state.future.length > 0}
        autosave={autosave}
        speed={playback.state.speed}
        onUndo={() => dispatch({ type: "undo" })}
        onRedo={() => dispatch({ type: "redo" })}
        onPlay={playback.play}
        onPause={playback.pause}
        onRestart={playback.restart}
        onSpeed={playback.setSpeed}
        onStart={onStart}
        on3D={() => setView("3d")}
        onPrint={() => {
          setPrintOptions((options) => ({ ...options, form: chooseForm(state.project) }));
          setView("print");
        }}
        onMore={() => setSizeOpen(true)}
        onExport={onExport}
        onImport={onImport}
        onExit={
          onExit
            ? () => {
                setExitError(null);
                setExitOpen(true);
              }
            : undefined
        }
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

      <div className={panelCollapsed ? "editor-body draw collapsed" : "editor-body draw"}>
        <main className="canvas-wrap">
          <Workspace
            project={state.project}
            route={evaluation.route}
            selectedId={state.selectedId}
            level={state.currentLevel}
            maxLevel={state.maxLevel}
            mode={viewMode}
            zoom={zoom}
            playback={{ t: playback.state.t, level: playback.state.level }}
            onMode={setViewMode}
            onZoom={setZoom}
            onCellClick={onCellClick}
            onLevel={(level) => dispatch({ type: "setLevel", level })}
          />
        </main>
        {panelCollapsed ? (
          <button type="button" className="panel-open" aria-label="Открыть панель" onClick={() => setPanelCollapsed(false)}>
            ‹
          </button>
        ) : (
          <CubePanel
            usage={usage}
            selectedType={state.selectedType}
            setProfile={state.project.setProfile}
            selected={selected}
            evaluation={evaluation}
            onSelect={(type) => dispatch({ type: "setType", cubeType: type })}
            onRotate={() => {
              if (selected) dispatch({ type: "rotate", id: selected.id, delta: 90 });
            }}
            onFlip={() => {
              if (selected) dispatch({ type: "flip", id: selected.id });
            }}
            onDelete={() => {
              if (selected) dispatch({ type: "erase", id: selected.id });
            }}
            onSetStart={onSetStart}
            onClearStart={() => dispatch({ type: "clearStart" })}
            onCollapse={() => setPanelCollapsed(true)}
          />
        )}
      </div>

      <StatusBar
        currentLevel={state.currentLevel}
        maxLevel={state.maxLevel}
        score={evaluation.score.total}
        status={evaluation.status}
        warnings={evaluation.errors}
        onLevel={(level) => dispatch({ type: "setLevel", level })}
        onAddLevel={() => dispatch({ type: "addLevel" })}
        onRemoveLevel={() => dispatch({ type: "removeLevel" })}
        onShowWarnings={() => document.querySelector(".warnings")?.scrollIntoView({ behavior: "smooth" })}
      />

      <Warnings errors={evaluation.errors} noFinish={noFinish} onFocus={onFocus} />

      {state.notice ? <div className="notice">{state.notice}</div> : null}
      {importError ? <div className="notice">{importError}</div> : null}

      <SheetSizeDialog
        open={sizeOpen}
        project={state.project}
        onClose={() => setSizeOpen(false)}
        onApply={(next) => {
          dispatch({ type: "resizeSheet", grid: next.grid });
          setSizeOpen(false);
        }}
      />

      {exitOpen ? (
        <div className="dialog-backdrop" role="presentation">
          <section className="dialog" role="dialog" aria-modal="true" aria-label="Выйти в меню">
            <h2>Выйти в меню?</h2>
            <p className="muted">Сохранить изменения в этой работе?</p>
            {exitError ? <div className="dialog-warning">{exitError}</div> : null}
            <div className="dialog-actions">
              <button type="button" onClick={() => setExitOpen(false)}>
                Отмена
              </button>
              <button type="button" onClick={exitWithoutSave}>
                Без сохранения
              </button>
              <button type="button" onClick={() => void exitWithSave()}>
                Сохранить и выйти
              </button>
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
}
