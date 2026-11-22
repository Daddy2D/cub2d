import { describe, it, expect, vi } from "vitest";
import { render, fireEvent } from "@testing-library/react";
import { NewProjectForm } from "../../src/ui/NewProjectForm";

describe("NewProjectForm", () => {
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
});
