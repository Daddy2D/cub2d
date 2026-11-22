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
    expect(document.querySelectorAll("[data-shadow]")).toHaveLength(1);
  });
  it("changes zoom through the slider", () => {
    const onZoom = vi.fn();
    const { getByRole } = render(<Workspace project={makeProject([])} route={route} selectedId={null} level={1} maxLevel={1} mode="stacked" zoom={1} onMode={() => {}} onZoom={onZoom} onCellClick={() => {}} onLevel={() => {}} />);
    fireEvent.change(getByRole("slider", { name: /масштаб/i }), { target: { value: "1.5" } });
    expect(onZoom).toHaveBeenCalledWith(1.5);
  });
});
