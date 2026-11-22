# CUBORO Draw UI v1.1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the CUBORO editor around a Draw-like sheet: compact levels, isometric cube picker, smooth channels, 2D ball animation, zoom, resizable sheet, stacked/side-by-side views.

**Architecture:** Keep the v1 domain, solver, score, print, 3D, PWA and LAN server. Add a sheet-oriented presentation layer and a few pure helpers: widened grid/resize preview, isometric icon model, smooth path/label layout, sheet workspace, playback. The project JSON remains the single source of truth.

**Tech Stack:** Existing React + TypeScript + Vite, SVG, Three.js, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-11-22-cuboro-draw-ui-design.md`  
**Base spec:** `docs/superpowers/specs/2026-11-22-cuboro-browser-design.md`

## Global Constraints

- Grid is `{ cols: 3..11, rows: 3..15 }`; 5×15 is valid; old 5×15-invalid test is intentionally replaced.
- Default sheet: 8×8. Presets: 6×6, 8×8, 11×8, 11×15; custom 3..11 × 3..15.
- Screen zoom is 50–200%; print cells stay 11 mm and are unaffected by screen zoom.
- Resize is a pending preview: the project keeps the old grid until every cube fits; cubes are never deleted automatically; autosave/export/sync only see valid projects.
- Isometric cube icons are procedural from `CubeSpec`; no Cuboro Draw assets.
- Route stays automatic; no freehand route drawing.
- Channels, routes and labels use smooth curves and explicit layers; no double strokes, no label/route overlap.
- 2D playback uses the same `RouteResult`; 3D and server behavior stay compatible.
- All v1 tests and e2e remain green after intentional schema-test updates.
- UI copy is Russian; mouse-first; target 1366×768.

## Review Focus

1. Shrinking the sheet with cubes outside must never persist an invalid grid or delete cubes.
2. An 8×8 sheet at default zoom must fit a 1366×768 laptop without horizontal scrolling.
3. Smooth curves must join exactly at cell boundaries and must not double-stroke shared edges.
4. Isometric icons must match the real channel geometry (2, 3, 7–12, MK), not just look plausible.
5. Playback in “Стопка” must follow the ball across levels without changing the project or edit history.

## File Map

```
shared/schema.ts                    # widen GridSchema
src/domain/sheet.ts                 # resize preview/apply
src/print/layout.ts                 # arbitrary grid -> form
src/render2d/iso.ts                 # isometric icon model
src/render2d/CubeIcon.tsx           # isometric SVG component
src/render2d/smooth.ts              # cubic path + rounded route
src/render2d/labels.ts              # number-corner selection
src/render2d/notation.ts            # smooth channel paths
src/render2d/CubeSymbol.tsx         # smooth/cover layers
src/render2d/Sheet.tsx              # one level sheet
src/ui/Workspace.tsx                # stacked/side-by-side + zoom
src/ui/EditorToolbar.tsx            # thin top bar
src/ui/CubePanel.tsx                # selected cube + isometric palette
src/ui/StatusBar.tsx                # levels, score, status
src/ui/SheetSizeDialog.tsx          # create/change sheet
src/ui/usePlayback.ts               # 2D ball playhead
src/ui/EditorScreen.tsx             # composition
src/App.tsx                         # new-project presets/custom size
tests/... , e2e/...
```

---

### Task 1: Widen the grid, resize preview, print selection

**Files:**
- Modify: `shared/schema.ts`
- Create: `src/domain/sheet.ts`
- Modify: `src/print/layout.ts`
- Test: `tests/domain/schema.test.ts`, `tests/domain/sheet.test.ts`, `tests/print/layout.test.ts`

**Interfaces:**
- Consumes: `Project`, `Placement`, `Grid`.
- Produces:
  - `GridSchema` with integer `cols` 3..11 and `rows` 3..15.
  - `ResizePreview { grid: Grid; outside: Placement[]; canApply: boolean }`.
  - `previewResize(project: Project, grid: Grid): ResizePreview`.
  - `applyResize(project: Project, grid: Grid): Project` — throws `Error("Сначала перенесите кубики за границы")` if `outside.length > 0`.
  - `chooseForm(project: Project): FormId` chooses 4 for `cols<=5 && rows<=8`, 1 for `cols<=11 && rows<=8`, else 2.

- [ ] **Step 1: Update the schema test for the new grid**

`tests/domain/schema.test.ts`:
```ts
it("accepts a 5×15 grid", () => {
  expect(ProjectSchema.safeParse({ ...base, grid: { cols: 5, rows: 15 } }).success).toBe(true);
});
it("rejects a 2×15 grid", () => {
  expect(ProjectSchema.safeParse({ ...base, grid: { cols: 2, rows: 15 } }).success).toBe(false);
});
```
Remove/replace the old `rejects a 5×15 grid` test. Keep the column-outside-grid test, updating its grid/placement to a still-invalid case if needed.

- [ ] **Step 2: Run it to verify it fails**

Run: `npx vitest run tests/domain/schema.test.ts`
Expected: FAIL — 5×15 rejected.

- [ ] **Step 3: Implement the widened schema**

In `shared/schema.ts`:
```ts
export const GridSchema = z.object({
  cols: z.number().int().min(3).max(11),
  rows: z.number().int().min(3).max(15),
});
```
Keep `ProjectSchema` checks `col <= cols`, `row <= rows`; `LessonSchema` uses the same grid. Update any type-guard code that assumed the old union.

- [ ] **Step 4: Run schema tests**

Run: `npx vitest run tests/domain/schema.test.ts`
Expected: PASS.

- [ ] **Step 5: Write failing resize tests**

`tests/domain/sheet.test.ts`:
```ts
import { describe, it, expect } from "vitest";
import { previewResize, applyResize } from "../../src/domain/sheet";
import { makeProject } from "../fixtures";

const placement = (id: string, col: number, row: number) => ({
  id, type: 2 as const, cell: { col, row, level: 1 }, rotation: 0 as const, flipped: false,
});

describe("sheet resize", () => {
  it("keeps the old grid and reports cubes outside a smaller preview", () => {
    const project = makeProject([placement("a", 1, 1), placement("b", 8, 1)]);
    const preview = previewResize(project, { cols: 6, rows: 8 });
    expect(preview.grid).toEqual({ cols: 6, rows: 8 });
    expect(preview.outside.map((p) => p.id)).toEqual(["b"]);
    expect(preview.canApply).toBe(false);
    expect(project.grid).toEqual({ cols: 11, rows: 8 });
  });
  it("applies only when every cube fits", () => {
    const project = makeProject([placement("a", 1, 1), placement("b", 6, 1)]);
    const preview = previewResize(project, { cols: 6, rows: 8 });
    expect(preview.canApply).toBe(true);
    expect(applyResize(project, { cols: 6, rows: 8 }).grid).toEqual({ cols: 6, rows: 8 });
    expect(() => applyResize(project, { cols: 5, rows: 8 })).toThrow(/границ/i);
  });
  it("does not delete cubes during a rejected shrink", () => {
    const project = makeProject([placement("a", 1, 1), placement("b", 8, 1)]);
    expect(previewResize(project, { cols: 5, rows: 8 }).outside).toHaveLength(1);
    expect(project.placements).toHaveLength(2);
  });
});
```

- [ ] **Step 6: Run it to verify it fails**

Run: `npx vitest run tests/domain/sheet.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 7: Implement `src/domain/sheet.ts`**

`previewResize` returns the proposed grid, the placements with `col > grid.cols || row > grid.rows`, and `canApply = outside.length === 0`. `applyResize` calls `previewResize` and throws if not applyable; otherwise returns `{ ...project, grid, updatedAt: new Date().toISOString() }`. It never filters placements.

- [ ] **Step 8: Update print form selection**

`chooseForm`:
```ts
if (project.grid.cols <= 5 && project.grid.rows <= 8) return 4;
if (project.grid.cols <= 11 && project.grid.rows <= 8) return 1;
return 2;
```
`buildPrintPages` keeps explicit form selection; if a chosen form's slots cannot hold a level, return `form-too-small`. Add tests:
```ts
expect(chooseForm(makeProject([], { grid: { cols: 5, rows: 15 } }))).toBe(2);
expect(chooseForm(makeProject([], { grid: { cols: 8, rows: 8 } }))).toBe(1);
expect(chooseForm(makeProject([], { grid: { cols: 5, rows: 8 } }))).toBe(4);
```

- [ ] **Step 9: Run all task tests and commit**

Run: `npx vitest run tests/domain/schema.test.ts tests/domain/sheet.test.ts tests/print/layout.test.ts && npm test`
Expected: PASS.
```bash
git add shared/schema.ts src/domain/sheet.ts src/print/layout.ts tests/domain tests/print
git commit -m "feat: widen sheet grid and add resize preview"
```

---

### Task 2: Isometric cube model and picker icon

**Files:**
- Create: `src/render2d/iso.ts`, `src/render2d/CubeIcon.tsx`
- Test: `tests/render2d/iso.test.ts`, `tests/render2d/cubeIcon.test.tsx`

**Interfaces:**
- Consumes: `CubeTypeId`, `Orientation`, `CubeSpec`, `getCube`, `effectiveGrooves`, `orientChannel`.
- Produces:
  - `IsoFace { d: string; tone: "top" | "left" | "right"; }`.
  - `IsoChannel { d: string; kind: "groove" | "tunnel" | "drop"; }`.
  - `IsoModel { type; symbol; faces: IsoFace[]; channels: IsoChannel[]; drop: { cx; cy } | null }`.
  - `buildIsoModel(type: CubeTypeId, orientation: Orientation): IsoModel`.
  - `CubeIcon(props: { type; orientation?; size?: number; count?: number; selected?: boolean; onClick?(): void; title?: string })`.

- [ ] **Step 1: Write the failing isometric model tests**

`tests/render2d/iso.test.ts`:
```ts
import { describe, it, expect } from "vitest";
import { buildIsoModel } from "../../src/render2d/iso";

describe("isometric cube model", () => {
  it("draws three visible faces and the cube number", () => {
    const m = buildIsoModel(2, { rotation: 0, flipped: false });
    expect(m.faces).toHaveLength(3);
    expect(m.symbol).toBe("2");
    expect(m.channels.some((c) => c.kind === "groove")).toBe(true);
    expect(m.channels.some((c) => c.kind === "tunnel")).toBe(true);
  });
  it("uses U for the support cube and MK for the collector", () => {
    expect(buildIsoModel(1, { rotation: 0, flipped: false }).symbol).toBe("U");
    expect(buildIsoModel("MK", { rotation: 0, flipped: false }).symbol).toBe("MK");
  });
  it("shows a drop for 11 and 12", () => {
    expect(buildIsoModel(11, { rotation: 0, flipped: false }).drop).not.toBeNull();
    expect(buildIsoModel(12, { rotation: 0, flipped: false }).drop).not.toBeNull();
  });
});
```

- [ ] **Step 2: Run it to verify it fails**

Run: `npx vitest run tests/render2d/iso.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement the isometric projection**

Use a 0–100 viewBox. Projection:
```ts
const project = (p: Vec3) => ({
  x: 50 + (p.x - p.y) * 32,
  y: 70 + (p.x + p.y) * 16 - p.z * 38,
});
```
Top face is the diamond over the top; left/right faces are parallelograms. Faces use tones `#efe0bd`, `#d9c49a`, `#c8ae7f`. Grooves are white paths on the top diamond; tunnels are dark dashed paths on the side faces; drop is a dark circle at the center of the top.

`buildIsoModel` uses `effectiveGrooves` and `orientChannel` from the domain, so the icon matches the schematic and 3D. Keep it simple; no shading gradients.

- [ ] **Step 4: Run the model tests**

Run: `npx vitest run tests/render2d/iso.test.ts`
Expected: PASS.

- [ ] **Step 5: Write the failing CubeIcon component test**

`tests/render2d/cubeIcon.test.tsx`:
```tsx
import { describe, it, expect, vi } from "vitest";
import { render, fireEvent } from "@testing-library/react";
import { CubeIcon } from "../../src/render2d/CubeIcon";

describe("CubeIcon", () => {
  it("renders a selectable isometric cube with a count and number", () => {
    const onClick = vi.fn();
    const { container, getByText } = render(<CubeIcon type={2} count={1} onClick={onClick} />);
    expect(getByText("2")).toBeInTheDocument();
    expect(getByText("1")).toBeInTheDocument();
    fireEvent.click(container.querySelector("[data-iso-cube]")!);
    expect(onClick).toHaveBeenCalled();
  });
});
```

- [ ] **Step 6: Run it to verify it fails**

Run: `npx vitest run tests/render2d/cubeIcon.test.tsx`
Expected: FAIL — module not found.

- [ ] **Step 7: Implement `CubeIcon`**

`CubeIcon` renders an SVG with `data-iso-cube`, faces, channels, symbol, optional count badge, and a selected outline. Props: `type`, `orientation = {rotation:0,flipped:false}`, `size = 64`, `count`, `selected`, `onClick`, `title`. Add `aria-label={`Кубик ${type}`}`. Use `role="button"` and keyboard activation.

- [ ] **Step 8: Run all task tests and commit**

Run: `npx vitest run tests/render2d/iso.test.ts tests/render2d/cubeIcon.test.tsx && npm test`
Expected: PASS.
```bash
git add src/render2d/iso.ts src/render2d/CubeIcon.tsx tests/render2d
git commit -m "feat: add procedural isometric cube icons"
```

---

### Task 3: Smooth channel paths and label placement

**Files:**
- Create: `src/render2d/smooth.ts`, `src/render2d/labels.ts`
- Modify: `src/render2d/notation.ts`, `src/render2d/CubeSymbol.tsx`
- Test: `tests/render2d/smooth.test.ts`, `tests/render2d/labels.test.ts`, `tests/render2d/notation.test.ts`

**Interfaces:**
- Consumes: `Vec3`, `DrawChannel`, `ChannelSpec`.
- Produces:
  - `smoothPath(points: Vec3[], cell: number): string` — cubic path; straight two-point paths remain `M ... L ...`.
  - `roundedRoute(points: Vec3[], cell: number, radius: number): string` — rounded polyline.
  - `pickNumberCorner(occupied: Array<"tl" | "tr" | "bl" | "br">): "tl" | "tr" | "bl" | "br"` — chooses the least occupied corner.
  - `channelPathToSvg` remains for tests, but `buildSymbolModel` uses `smoothPath`.

- [ ] **Step 1: Write the failing smooth path tests**

`tests/render2d/smooth.test.ts`:
```ts
import { describe, it, expect } from "vitest";
import { smoothPath, roundedRoute } from "../../src/render2d/smooth";

describe("smooth paths", () => {
  it("keeps a straight channel straight", () => {
    expect(smoothPath([{ x: 0, y: 0.5, z: 1 }, { x: 1, y: 0.5, z: 1 }], 100)).toBe("M 0 50 L 100 50");
  });
  it("uses a cubic command for a corner", () => {
    const d = smoothPath([{ x: 0, y: 0.5, z: 1 }, { x: 0.15, y: 0.15, z: 1 }, { x: 0.5, y: 0, z: 1 }], 100);
    expect(d).toContain("C");
  });
  it("rounds route corners without changing the endpoints", () => {
    const d = roundedRoute([{ x: 0, y: 0.5, z: 1 }, { x: 0.5, y: 0.5, z: 1 }, { x: 0.5, y: 0, z: 1 }], 100, 8);
    expect(d.startsWith("M 0 50")).toBe(true);
    expect(d).toContain("Q");
  });
});
```

- [ ] **Step 2: Run it to verify it fails**

Run: `npx vitest run tests/render2d/smooth.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement smooth paths**

For three-point curves, use the middle point as a control: `M a Q b c`; for more points, Catmull-Rom to cubic Beziers. Format coordinates to 1–2 decimals. `roundedRoute` inserts quadratic corners with the given pixel radius, clamped to half the adjacent segment.

- [ ] **Step 4: Run smooth tests**

Run: `npx vitest run tests/render2d/smooth.test.ts`
Expected: PASS.

- [ ] **Step 5: Write failing label tests**

`tests/render2d/labels.test.ts`:
```ts
import { describe, it, expect } from "vitest";
import { pickNumberCorner } from "../../src/render2d/labels";

describe("number corner", () => {
  it("prefers top-right when free", () => {
    expect(pickNumberCorner([])).toBe("tr");
  });
  it("avoids a corner occupied by a channel", () => {
    expect(pickNumberCorner(["tr"])).toBe("tl");
  });
});
```
The helper accepts occupied corner ids (`tl`, `tr`, `bl`, `br`) rather than SVG strings, so the notation layer computes occupancy from channel endpoints.

- [ ] **Step 6: Implement labels and use smooth paths**

`pickNumberCorner(occupied)` returns the first free corner in `["tr","tl","bl","br"]`, falling back to `"tr"`. In `notation.ts`, replace `channelPathToSvg` with `smoothPath` for non-straight channels; in `CubeSymbol.tsx`, draw the number in a small background pocket at the chosen corner and draw `kind === "cover"` as a thin solid line (already true in v1). Add `data-number-corner` to the number.

- [ ] **Step 7: Run all render2d tests and commit**

Run: `npx vitest run tests/render2d && npm test`
Expected: PASS.
```bash
git add src/render2d/smooth.ts src/render2d/labels.ts src/render2d/notation.ts src/render2d/CubeSymbol.tsx tests/render2d
git commit -m "feat: smooth channels and collision-aware numbers"
```

---

### Task 4: Sheet component and stacked/side-by-side workspace

**Files:**
- Create: `src/render2d/Sheet.tsx`, `src/ui/Workspace.tsx`
- Modify: `src/ui/EditorScreen.tsx`, `src/styles.css`
- Test: `tests/render2d/sheet.test.tsx`, `tests/ui/workspace.test.tsx`

**Interfaces:**
- Consumes: `Project`, `RouteResult`, `Cell`, `CubeSymbol`, `smoothPath`/`roundedRoute`.
- Produces:
  - `Sheet(props: { project; level; route; selectedId?; active?; zoom; mode: "stacked" | "side"; showLowerShadows?; playback?: { t: number; level?: number }; onCellClick(cell): void; onActivate?(): void })`.
  - `Workspace(props: { project; route; selectedId; level; maxLevel; mode; zoom; onMode(mode): void; onZoom(zoom): void; onCellClick; onLevel(level): void })`.

- [ ] **Step 1: Write the failing Sheet test**

`tests/render2d/sheet.test.tsx`:
```tsx
import { describe, it, expect, vi } from "vitest";
import { render, fireEvent } from "@testing-library/react";
import { Sheet } from "../../src/render2d/Sheet";
import { makeProject } from "../fixtures";

const route = { path: [], segments: [], touches: {}, totalTouches: 0, finish: null, errors: [] };

describe("Sheet", () => {
  it("renders every cell of an 8×8 sheet and reports clicks", () => {
    const project = makeProject([], { grid: { cols: 8, rows: 8 } });
    const onClick = vi.fn();
    const { container } = render(<Sheet project={project} level={1} route={route} zoom={1} mode="stacked" onCellClick={onClick} />);
    expect(container.querySelectorAll("[data-cell]")).toHaveLength(64);
    fireEvent.click(container.querySelector("[data-cell='8-8']")!);
    expect(onClick).toHaveBeenCalledWith({ col: 8, row: 8, level: 1 });
  });
  it("draws lower-level shadows only in stacked mode", () => {
    const project = makeProject([
      { id: "a", type: 2, cell: { col: 1, row: 1, level: 1 }, rotation: 0, flipped: false },
      { id: "b", type: 2, cell: { col: 1, row: 1, level: 2 }, rotation: 0, flipped: false },
    ]);
    const { container } = render(<Sheet project={project} level={2} route={route} zoom={1} mode="stacked" showLowerShadows onCellClick={() => {}} />);
    expect(container.querySelectorAll("[data-shadow]").length).toBe(1);
  });
});
```

- [ ] **Step 2: Run it to verify it fails**

Run: `npx vitest run tests/render2d/sheet.test.tsx`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement `Sheet`**

`Sheet` is the single-level renderer extracted from `LevelCanvas`:
- `viewBox 0 0 cols*100 rows*100`; `width = cols * 44 * zoom` px; `height = rows * 44 * zoom`.
- Grid lines, coordinates, level header, current cubes, lower shadows in stacked mode, route, start/finish, labels.
- In `mode="side"`, no lower shadows; render the sheet as an independent card with a yellow level header.
- `data-sheet-level`, `data-cell`, `data-shadow`.
- Route uses `roundedRoute`; channels use `smoothPath`.
- Number labels use `pickNumberCorner`.
- At `zoom < 0.6`, hide numbers/arrows (add `data-simplified`).

- [ ] **Step 4: Write the failing Workspace test**

`tests/ui/workspace.test.tsx`:
```tsx
import { describe, it, expect, vi } from "vitest";
import { render, fireEvent } from "@testing-library/react";
import { Workspace } from "../../src/ui/Workspace";
import { makeProject } from "../fixtures";

const route = { path: [], segments: [], touches: {}, totalTouches: 0, finish: null, errors: [] };

describe("Workspace", () => {
  it("switches between stacked and side-by-side views", () => {
    const project = makeProject([
      { id: "a", type: 2, cell: { col: 1, row: 1, level: 1 }, rotation: 0, flipped: false },
      { id: "b", type: 2, cell: { col: 1, row: 1, level: 2 }, rotation: 0, flipped: false },
    ]);
    const onMode = vi.fn();
    const { getByRole, rerender } = render(<Workspace project={project} route={route} selectedId={null} level={1} maxLevel={2} mode="stacked" zoom={1} onMode={onMode} onZoom={() => {}} onCellClick={() => {}} onLevel={() => {}} />);
    fireEvent.click(getByRole("button", { name: "Рядом" }));
    expect(onMode).toHaveBeenCalledWith("side");
    rerender(<Workspace project={project} route={route} selectedId={null} level={1} maxLevel={2} mode="side" zoom={1} onMode={onMode} onZoom={() => {}} onCellClick={() => {}} onLevel={() => {}} />);
    expect(document.querySelectorAll("[data-sheet-level]")).toHaveLength(2);
  });
  it("changes zoom through the slider", () => {
    const onZoom = vi.fn();
    const { getByRole } = render(<Workspace project={makeProject([])} route={route} selectedId={null} level={1} maxLevel={2} mode="stacked" zoom={1} onMode={() => {}} onZoom={onZoom} onCellClick={() => {}} onLevel={() => {}} />);
    fireEvent.change(getByRole("slider", { name: /масштаб/i }), { target: { value: "1.5" } });
    expect(onZoom).toHaveBeenCalledWith(1.5);
  });
});
```

- [ ] **Step 5: Implement `Workspace`**

Renders the view toggle, zoom slider/`По ширине`, and either one `Sheet` (stacked) or a horizontal flex row of `Sheet`s for every level from 1 to `maxLevel` (side). `maxLevel = Math.max(level, ...placements.map(p=>p.cell.level), 1)`. The slider range is `0.5..2`, step `0.1`. Add `aria-label="Масштаб"` and `aria-label="Вид"`.

- [ ] **Step 6: Integrate into `EditorScreen`**

Replace `LevelCanvas` usage with `Workspace`, keeping existing state/dispatch. Add UI state `viewMode: "stacked" | "side"` and `zoom: number` (default 1). Persist them in `localStorage` under `cuboro-view`. Keep selection/level across mode changes. Remove the permanent `Palette`/`Inspector` columns in a later task; for now leave them and let the workspace fill the center.

- [ ] **Step 7: Run tests and commit**

Run: `npx vitest run tests/render2d/sheet.test.tsx tests/ui/workspace.test.tsx && npm test`
Expected: PASS.
```bash
git add src/render2d/Sheet.tsx src/ui/Workspace.tsx src/ui/EditorScreen.tsx src/styles.css tests/render2d tests/ui
git commit -m "feat: add sheet workspace with stacked and side views"
```

---

### Task 5: Thin toolbar, contextual cube panel, status bar

**Files:**
- Create: `src/ui/EditorToolbar.tsx`, `src/ui/CubePanel.tsx`, `src/ui/StatusBar.tsx`, `src/ui/NewProjectForm.tsx`
- Modify: `src/ui/EditorScreen.tsx`, `src/App.tsx`, `src/styles.css`
- Test: `tests/ui/editorShell.test.tsx`, `tests/ui/newProject.test.tsx`

**Interfaces:**
- Consumes: `Project`, `Evaluation`, `EditorState`, `CubeTypeId`, `SET_PROFILES`, `CubeIcon`.
- Produces:
  - `EditorToolbar(props: { title; canUndo; canRedo; autosave; playing; onUndo; onRedo; onPlay; onPause; onRestart; on3D; onPrint; onMore; onSync? })`.
  - `CubePanel(props: { usage; selectedType; setProfile; selected: Placement | null; evaluation; onSelect; onRotate; onFlip; onDelete; onSetStart; onClearStart; onCollapse })`.
  - `StatusBar(props: { level; maxLevel; score; status; warnings; onLevel; onAddLevel; onRemoveLevel; onShowWarnings })`.
  - `NewProjectForm(props: { onCreate(project: Project): void })` with title/authors/set/sheet size presets/custom.

- [ ] **Step 1: Write the failing shell test**

`tests/ui/editorShell.test.tsx`:
```tsx
import { describe, it, expect, vi } from "vitest";
import { render, fireEvent } from "@testing-library/react";
import { EditorScreen } from "../../src/ui/EditorScreen";
import { makeProject } from "../fixtures";

describe("Draw-like editor shell", () => {
  it("shows the isometric palette and uses it to place a cube", () => {
    const { getByRole, container } = render(<EditorScreen initialProject={makeProject([])} save={async () => {}} />);
    fireEvent.click(getByRole("button", { name: /Кубик 2/ }));
    fireEvent.click(container.querySelector("[data-cell='1-1']")!);
    expect(container.querySelector("[data-cube-type='2']")).toBeTruthy();
  });
  it("has a collapsible context panel", () => {
    const { getByRole, queryByLabelText } = render(<EditorScreen initialProject={makeProject([])} save={async () => {}} />);
    expect(queryByLabelText("Кубики")).toBeInTheDocument();
    fireEvent.click(getByRole("button", { name: /свернуть/i }));
    expect(queryByLabelText("Кубики")).not.toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run it to verify it fails**

Run: `npx vitest run tests/ui/editorShell.test.tsx`
Expected: FAIL — old palette/inspector and no collapse.

- [ ] **Step 3: Implement the toolbar, panel and status bar**

`EditorToolbar` is a single row with title (editable), undo/redo, play/pause/restart, `Стопка|Рядом`, zoom slider and fit, 3D, Печать, Ещё, sync status. Use icons+aria-labels; no permanent left palette or right inspector.

`CubePanel` is the right side:
- selected cube preview via `CubeIcon` size 96 with rotate/flip/delete/start controls;
- `Кубики` grid of `CubeIcon` buttons, 2 columns, counts;
- compact score/status/warnings.

`StatusBar` at the bottom: level buttons, +/−, score, status, warnings count.

`EditorScreen` composes toolbar + workspace + panel + status; panel collapse is UI state; on narrow screens it becomes a drawer.

- [ ] **Step 4: Implement `NewProjectForm` and wire `App`**

Fields: title, authors, set, sheet size. Presets `6×6`, `8×8`, `11×8`, `11×15`; custom cols/rows 3..11/3..15; default `8×8`. On submit create a Project with the chosen grid (default `standard54`). Keep the project list and lesson join.

- [ ] **Step 5: Write NewProjectForm test**

`tests/ui/newProject.test.tsx`:
```tsx
import { describe, it, expect, vi } from "vitest";
import { render, fireEvent } from "@testing-library/react";
import { NewProjectForm } from "../../src/ui/NewProjectForm";

it("creates an 8×8 project by default", () => {
  const onCreate = vi.fn();
  const { getByLabelText, getByRole } = render(<NewProjectForm onCreate={onCreate} />);
  fireEvent.change(getByLabelText(/заголовок/i), { target: { value: "Мост" } });
  fireEvent.click(getByRole("button", { name: /создать/i }));
  expect(onCreate).toHaveBeenCalledWith(expect.objectContaining({ grid: { cols: 8, rows: 8 }, title: "Мост" }));
});
it("accepts a custom 6×9 sheet", () => {
  const onCreate = vi.fn();
  const { getByLabelText, getByRole } = render(<NewProjectForm onCreate={onCreate} />);
  fireEvent.change(getByLabelText(/заголовок/i), { target: { value: "Своя" } });
  fireEvent.change(getByLabelText(/колонки/i), { target: { value: "6" } });
  fireEvent.change(getByLabelText(/ряды/i), { target: { value: "9" } });
  fireEvent.click(getByRole("button", { name: /создать/i }));
  expect(onCreate).toHaveBeenCalledWith(expect.objectContaining({ grid: { cols: 6, rows: 9 } }));
});
```

- [ ] **Step 6: Run tests and commit**

Run: `npx vitest run tests/ui/editorShell.test.tsx tests/ui/newProject.test.tsx && npm test`
Expected: PASS.
```bash
git add src/ui/EditorToolbar.tsx src/ui/CubePanel.tsx src/ui/StatusBar.tsx src/ui/NewProjectForm.tsx src/ui/EditorScreen.tsx src/App.tsx src/styles.css tests/ui
git commit -m "feat: rebuild editor shell around the sheet"
```

---

### Task 6: Sheet size dialog with safe shrink preview

**Files:**
- Create: `src/ui/SheetSizeDialog.tsx`
- Modify: `src/ui/EditorScreen.tsx`, `src/ui/EditorToolbar.tsx`, `src/styles.css`
- Test: `tests/ui/sheetSize.test.tsx`

**Interfaces:**
- Consumes: `Project`, `Grid`, `previewResize`, `applyResize`.
- Produces:
  - `SheetSizeDialog(props: { open; project; onApply(project: Project): void; onClose(): void })`.
  - `SheetSizeButton`/toolbar action opening the dialog.
  - `EditorAction` gets `{ type: "resizeSheet"; grid: Grid }`.

- [ ] **Step 1: Write the failing dialog test**

`tests/ui/sheetSize.test.tsx`:
```tsx
import { describe, it, expect, vi } from "vitest";
import { render, fireEvent } from "@testing-library/react";
import { SheetSizeDialog } from "../../src/ui/SheetSizeDialog";
import { makeProject } from "../fixtures";

describe("SheetSizeDialog", () => {
  it("blocks shrink while a cube is outside and does not delete it", () => {
    const project = makeProject([
      { id: "a", type: 2, cell: { col: 8, row: 1, level: 1 }, rotation: 0, flipped: false },
    ]);
    const onApply = vi.fn();
    const { getByLabelText, getByRole, getByText } = render(<SheetSizeDialog open project={project} onApply={onApply} onClose={() => {}} />);
    fireEvent.change(getByLabelText(/колонки/i), { target: { value: "6" } });
    expect(getByText(/вне листа/i)).toBeInTheDocument();
    expect(getByRole("button", { name: /применить/i })).toBeDisabled();
    expect(project.placements).toHaveLength(1);
  });
  it("applies a valid shrink", () => {
    const project = makeProject([
      { id: "a", type: 2, cell: { col: 1, row: 1, level: 1 }, rotation: 0, flipped: false },
    ]);
    const onApply = vi.fn();
    const { getByLabelText, getByRole } = render(<SheetSizeDialog open project={project} onApply={onApply} onClose={() => {}} />);
    fireEvent.change(getByLabelText(/колонки/i), { target: { value: "6" } });
    fireEvent.click(getByRole("button", { name: /применить/i }));
    expect(onApply).toHaveBeenCalledWith(expect.objectContaining({ grid: { cols: 6, rows: 8 } }));
  });
});
```

- [ ] **Step 2: Run it to verify it fails**

Run: `npx vitest run tests/ui/sheetSize.test.tsx`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement the dialog**

Fields cols/rows with min/max 3/11 and 3/15. On change compute `previewResize(project, grid)`. Show:
- normal state: proposed size, «Применить»;
- outside state: `Кубиков вне листа: N`, list of coordinates, «Показать первый», disabled «Применить»;
- cancel keeps old project.
When apply, call `applyResize` and `onApply`.

- [ ] **Step 4: Wire the dialog into the editor**

Add «Размер листа» to the `Ещё` menu. Opening it pauses playback. On apply, dispatch a new `resizeSheet` action or replace the project while preserving history: add `EditorAction { type: "resizeSheet"; grid: Grid }` that calls `applyResize` and pushes history. Add a reducer test in `tests/domain/editor.test.ts`:
```ts
it("resizes only when no cube is outside", () => {
  // place at col8, try resize to 6 -> same grid; move to col1 -> resized
});
```

- [ ] **Step 5: Run tests and commit**

Run: `npx vitest run tests/ui/sheetSize.test.tsx tests/domain/editor.test.ts && npm test`
Expected: PASS.
```bash
git add src/ui/SheetSizeDialog.tsx src/ui/EditorScreen.tsx src/ui/EditorToolbar.tsx src/styles.css src/domain/editor.ts tests/ui tests/domain/editor.test.ts
git commit -m "feat: add safe sheet resize dialog"
```

---

### Task 7: 2D ball playback

**Files:**
- Create: `src/ui/usePlayback.ts`, `src/render2d/Ball.tsx`
- Modify: `src/render2d/Sheet.tsx`, `src/ui/EditorScreen.tsx`, `src/ui/EditorToolbar.tsx`
- Test: `tests/ui/playback.test.ts`, `tests/render2d/ball.test.tsx`

**Interfaces:**
- Consumes: `RouteResult`, `RouteSegment`, `Vec3`, `roundedRoute`.
- Produces:
  - `PlaybackState { playing; t; speed; level? }`.
  - `usePlayback(route: RouteResult, level: number): { state: PlaybackState; play(); pause(); restart(); setSpeed(x: number); setTime(t: number) }`.
  - `Ball(props: { point: Vec3; cell: number })`.

- [ ] **Step 1: Write the failing playback test**

`tests/ui/playback.test.ts`:
```ts
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { usePlayback } from "../../src/ui/usePlayback";

const route = {
  path: [{ x: 0.5, y: -0.5, z: 1 }, { x: 1.5, y: -0.5, z: 1 }],
  segments: [{ kind: "groove" as const, placementId: "a", path: [{ x: 0.5, y: -0.5, z: 1 }, { x: 1.5, y: -0.5, z: 1 }] }],
  touches: { a: 1 }, totalTouches: 1, finish: { kind: "surface" as const }, errors: [],
};

describe("2D playback", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());
  it("advances the playhead and stops at the end", () => {
    const { result } = renderHook(() => usePlayback(route, 1));
    act(() => result.current.play());
    act(() => { vi.advanceTimersByTime(2000); });
    expect(result.current.state.t).toBeGreaterThan(0);
    expect(result.current.state.t).toBeLessThanOrEqual(1);
  });
  it("can restart and pause", () => {
    const { result } = renderHook(() => usePlayback(route, 1));
    act(() => result.current.play());
    act(() => { vi.advanceTimersByTime(200); });
    act(() => result.current.pause());
    act(() => result.current.restart());
    expect(result.current.state.t).toBe(0);
    expect(result.current.state.playing).toBe(false);
  });
});
```

- [ ] **Step 2: Run it to verify it fails**

Run: `npx vitest run tests/ui/playback.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement `usePlayback`**

Use `requestAnimationFrame` in the browser and a fake-timer-friendly fallback in tests. Duration = path length / 1.5 cells/s; drops 1.5× slower. `t` is 0..1. `level` is derived from the current point `z`: `Math.max(1, Math.ceil(z))`, clamped to project level range. When `t` reaches 1, stop. `play` resets to 0 if already at 1. `restart` sets 0 and pauses. `setSpeed` multiplies rate.

In the browser, use `requestAnimationFrame`; in tests, the hook should also work with `vi.advanceTimersByTime` (use a 16 ms interval fallback when `requestAnimationFrame` is unavailable or fake timers are active). Keep the implementation simple and deterministic.

- [ ] **Step 4: Write the failing Ball test**

`tests/render2d/ball.test.tsx`:
```tsx
it("renders the ball at the given point", () => {
  const { container } = render(<svg><Ball point={{ x: 0.5, y: -0.5, z: 1 }} cell={100} /></svg>);
  expect(container.querySelector("[data-ball]")).toBeTruthy();
});
```

- [ ] **Step 5: Render the ball in `Sheet`**

`Sheet` receives optional `playback?: { t: number; level?: number }`. If `playback.level === sheet.level`, compute `pointAt` (reuse `positionAt`/`buildBallPath` from `src/render3d/ballAnimation.ts` or extract a shared `src/domain/path.ts`) and render `Ball` at `x*cell`, `-y*cell`. The ball layer is above route and below labels.

`EditorScreen` derives `currentLevel` from playback and switches active level in stacked mode when the ball moves to another level; side-by-side highlights the ball's sheet.

- [ ] **Step 6: Wire toolbar controls**

`EditorToolbar` play/pause/restart buttons call playback methods. Speed control 0.5×/1×/2×. The route must be valid; if not, play does nothing and the status shows the error.

- [ ] **Step 7: Run tests and commit**

Run: `npx vitest run tests/ui/playback.test.ts tests/render2d/ball.test.tsx && npm test`
Expected: PASS.
```bash
git add src/ui/usePlayback.ts src/render2d/Ball.tsx src/render2d/Sheet.tsx src/ui/EditorScreen.tsx src/ui/EditorToolbar.tsx tests/ui tests/render2d
git commit -m "feat: animate the ball on the 2D sheet"
```

---

### Task 8: End-to-end, visual regression, and polish

**Files:**
- Modify: `e2e/editor.spec.ts`, `e2e/print.spec.ts`
- Create: `e2e/draw-ui.spec.ts`
- Modify: `tests/setup.ts` if needed
- Test: Playwright and Vitest

- [ ] **Step 1: Add the Draw-like e2e**

`e2e/draw-ui.spec.ts`:
```ts
import { test, expect } from "@playwright/test";

test("Draw-like sheet: isometric picker, zoom, side view, animation", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel(/Заголовок/).fill("Draw UI");
  await page.getByRole("button", { name: /создать/i }).click();
  await page.getByRole("button", { name: /Кубик 11/ }).click();
  await page.locator("[data-cell='1-1']").click();
  await page.getByRole("button", { name: "Старт" }).click();
  await page.getByRole("button", { name: "Рядом" }).click();
  await expect(page.locator("[data-sheet-level]").first()).toBeVisible();
  await page.getByRole("button", { name: "Стопка" }).click();
  await expect(page.getByRole("slider", { name: /масштаб/i })).toBeVisible();
  await page.getByRole("button", { name: /играть/i }).click();
  await expect(page.locator("[data-ball]")).toBeVisible();
  await page.screenshot({ path: "test-results/draw-ui.png", fullPage: true });
});
```

- [ ] **Step 2: Add resize e2e**

```ts
test("resize blocks while a cube is outside", async ({ page }) => {
  // create 8×8, place a cube in column 8, open «Размер листа», set 6 columns
  // expect «вне листа» and disabled apply; no cube deleted
});
```

- [ ] **Step 3: Keep existing tests green**

Run:
```bash
npm test
npm run build
npm run build:server
npm run test:e2e
```
Expected: all pass; no serious/critical axe violations.

- [ ] **Step 4: Manual visual check**

Run `npm run dev`, open `http://localhost:5173`, create an 8×8 sheet, and verify:
- no horizontal scroll at 1366×768, default fit;
- isometric palette readable;
- smooth tunnel curves with no double strokes;
- no number/route overlap;
- side-by-side shows every level;
- ball playback follows levels;
- print form still 11 mm.

- [ ] **Step 5: Commit**

```bash
git add e2e tests src
git commit -m "test: cover draw-like ui, resize, and playback"
```

---

## Self-Review

**Spec coverage:** Tasks cover widened grid/resize (§6), isometric picker (§7), smooth drawing/layers (§8), sheet and views (§5), toolbar/panel/status (§4), zoom (§9), playback (§8.3), print impact (§11), tests (§13). The only deliberate simplification is that isometric icons use three flat faces and simple channel overlays, not full 3D shading.

**Step scan:** Each step names a test, a command, or an exact signature. The only two choices left to the builder are the exact isometric projection constants and the rAF/fake-timer fallback; both have observable tests.

**Type consistency:** `Grid`, `Sheet`, `Workspace`, `CubeIcon`, `IsoModel`, `previewResize`, `applyResize`, `usePlayback` are introduced once and reused. `Sheet` consumes the existing `RouteResult`; `Workspace` consumes `Sheet`; `EditorScreen` composes both.

**Review Focus mapping:** (1) resize blocking → Task 1/6 tests; (2) 8×8 fit → Task 4/8 e2e; (3) smooth joins → Task 3 tests and visual check; (4) isometric geometry → Task 2 tests; (5) playback level follow → Task 7 tests/e2e.

