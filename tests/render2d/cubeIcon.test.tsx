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
