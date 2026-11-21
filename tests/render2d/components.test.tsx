import { describe, it, expect, vi } from "vitest";
import { render, fireEvent } from "@testing-library/react";
import { CubeSymbol } from "../../src/render2d/CubeSymbol";
import { LevelCanvas } from "../../src/render2d/LevelCanvas";
import { makeProject } from "../fixtures";

describe("CubeSymbol", () => {
  it("renders the cube number and a selected outline", () => {
    const { container, getByText } = render(<CubeSymbol type={2} orientation={{ rotation: 0, flipped: false }} selected />);
    expect(getByText("2")).toBeInTheDocument();
    expect(container.querySelector("[data-selected='true']")).toBeTruthy();
  });
});

describe("LevelCanvas", () => {
  it("renders the grid and calls back with the clicked cell", () => {
    const project = makeProject([]);
    const onClick = vi.fn();
    const { container } = render(<LevelCanvas project={project} level={1} route={{ path: [], segments: [], touches: {}, totalTouches: 0, finish: null, errors: [] }} onCellClick={onClick} />);
    expect(container.querySelectorAll("[data-cell]")).toHaveLength(88);
    fireEvent.click(container.querySelector("[data-cell='1-1']")!);
    expect(onClick).toHaveBeenCalledWith({ col: 1, row: 1, level: 1 });
  });
});
