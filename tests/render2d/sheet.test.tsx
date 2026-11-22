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
