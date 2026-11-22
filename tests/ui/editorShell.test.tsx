import { describe, it, expect } from "vitest";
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
