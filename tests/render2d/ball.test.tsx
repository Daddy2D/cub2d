import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { Ball } from "../../src/render2d/Ball";

describe("Ball", () => {
  it("renders the ball at the given point", () => {
    const { container } = render(<svg><Ball point={{ x: 0.5, y: -0.5, z: 1 }} cell={100} /></svg>);
    expect(container.querySelector("[data-ball]")).toBeTruthy();
  });
});
