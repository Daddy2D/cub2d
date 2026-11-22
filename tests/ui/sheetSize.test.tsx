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
