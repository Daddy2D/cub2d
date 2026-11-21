import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { PrintView } from "../../src/print/PrintView";
import { evaluate } from "../../src/domain/evaluate";
import { makeProject } from "../fixtures";

describe("PrintView", () => {
  it("renders one sheet with the header and sheet number", () => {
    const project = makeProject([{ id: "a", type: 2, cell: { col: 1, row: 1, level: 1 }, rotation: 0, flipped: false }]);
    const route = { path: [], segments: [], touches: {}, totalTouches: 0, finish: null, errors: [] };
    const options = { form: 1 as const, color: true, includeCheck: false };
    const { container } = render(<PrintView project={project} route={route} options={options} onPrint={() => {}} />);
    expect(container.querySelectorAll("[data-sheet]")).toHaveLength(1);
    expect(container.textContent).toContain("Лист 1 из 1");
    expect(container.textContent).toContain("Имя");
  });
  it("adds the black-and-white class when color is false", () => {
    const project = makeProject([]);
    const route = { path: [], segments: [], touches: {}, totalTouches: 0, finish: null, errors: [] };
    const { container } = render(<PrintView project={project} route={route} options={{ form: 1, color: false, includeCheck: false }} onPrint={() => {}} />);
    expect(container.querySelector(".bw")).toBeTruthy();
  });
  it("prints an invalid status when a cube floats", () => {
    const project = makeProject([
      { id: "a", type: 2, cell: { col: 1, row: 1, level: 2 }, rotation: 0, flipped: false },
    ]);
    const route = { path: [], segments: [], touches: {}, totalTouches: 0, finish: null, errors: [] };
    const evaluation = evaluate(project);
    const { container } = render(<PrintView project={project} route={route} options={{ form: 1, color: true, includeCheck: true }} evaluation={evaluation} onPrint={() => {}} />);
    expect(container.textContent).toContain("Не работает");
    expect(container.textContent).toContain("висит");
  });
});
