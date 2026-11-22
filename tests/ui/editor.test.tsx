import { describe, it, expect, vi } from "vitest";
import { render, fireEvent } from "@testing-library/react";
import { EditorScreen } from "../../src/ui/EditorScreen";
import { makeProject } from "../fixtures";

const save = vi.fn().mockResolvedValue(undefined);

describe("EditorScreen", () => {
  it("places a cube, rotates it, and shows a score", async () => {
    const { getByRole, getByText, container } = render(<EditorScreen initialProject={makeProject([])} save={save} />);
    fireEvent.click(getByRole("button", { name: /Кубик 2/ }));
    fireEvent.click(container.querySelector("[data-cell='1-1']")!);
    expect(container.querySelector("[data-cube-type='2']")).toBeTruthy();
    fireEvent.click(getByRole("button", { name: /повернуть/i }));
    expect(getByText(/счёт/i)).toBeInTheDocument();
  });
  it("warns when there is no start", () => {
    const { getByText } = render(<EditorScreen initialProject={makeProject([])} save={save} />);
    expect(getByText(/старт не поставлен/i)).toBeInTheDocument();
  });
  it("sets a start on 11 and shows the route status", () => {
    const project = makeProject([
      { id: "s", type: 11, cell: { col: 1, row: 1, level: 1 }, rotation: 0, flipped: false },
    ]);
    const { getByRole, getByTestId, container } = render(<EditorScreen initialProject={project} save={save} />);
    fireEvent.click(container.querySelector("[data-cube-type='11']")!);
    fireEvent.click(getByRole("button", { name: "Старт" }));
    expect(getByTestId("workspace-status").textContent).toMatch(/не работает/i);
  });
  it("opens the print view", () => {
    const { getByRole, container } = render(<EditorScreen initialProject={makeProject([])} save={save} />);
    fireEvent.click(getByRole("button", { name: "Печать" }));
    expect(container.querySelector("[data-sheet]")).toBeTruthy();
  });
  it("asks before leaving and can discard changes", () => {
    const onExit = vi.fn();
    const project = makeProject([]);
    const { getByRole } = render(
      <EditorScreen initialProject={project} save={save} onExit={onExit} />,
    );
    fireEvent.click(getByRole("button", { name: "В меню" }));
    expect(getByRole("dialog", { name: "Выйти в меню" })).toBeTruthy();
    fireEvent.click(getByRole("button", { name: "Без сохранения" }));
    expect(onExit).toHaveBeenCalledWith(project);
  });
});
