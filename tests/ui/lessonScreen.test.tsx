import { describe, it, expect, vi } from "vitest";
import { render, fireEvent, waitFor } from "@testing-library/react";
import { LessonScreen } from "../../src/ui/LessonScreen";

const client = {
  getLesson: vi.fn().mockResolvedValue({ id: "l1", code: "ABC123", title: "Урок", date: "2026-11-22", setProfile: "standard54", grid: { cols: 11, rows: 8 } }),
  join: vi.fn().mockResolvedValue({ token: "tok", lesson: { id: "l1", code: "ABC123", title: "Урок" }, projectId: "p1" }),
} as any;

describe("LessonScreen", () => {
  it("joins a lesson by code and name", async () => {
    const onJoined = vi.fn();
    const { getByLabelText, getByRole } = render(<LessonScreen client={client} onJoined={onJoined} />);
    fireEvent.change(getByLabelText(/код урока/i), { target: { value: "ABC123" } });
    fireEvent.change(getByLabelText(/имя/i), { target: { value: "Аня" } });
    fireEvent.click(getByRole("button", { name: /войти/i }));
    expect(await client.join).toHaveBeenCalledWith("ABC123", "Аня");
    await waitFor(() =>
      expect(onJoined).toHaveBeenCalledWith(expect.objectContaining({ id: "l1" }), "tok", "p1", "Аня"),
    );
  });
});
