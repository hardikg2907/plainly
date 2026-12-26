// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { Formula } from "./shapes";

afterEach(cleanup);

it("draws a formula as MathML, and says it in words once", () => {
  const { container } = render(<Formula say="a times b, divided by 2"><mfrac><mrow><mi>a</mi><mo>·</mo><mi>b</mi></mrow><mn>2</mn></mfrac></Formula>);
  const math = container.querySelector("math")!;
  expect(math.namespaceURI).toBe("http://www.w3.org/1998/Math/MathML");
  expect(math.querySelector("mfrac")!.children).toHaveLength(2);
  expect(math.getAttribute("aria-hidden")).toBe("true");
  expect(screen.getByText("a times b, divided by 2").contains(math)).toBe(false);
});
it("comes in after the time that the scene gives", () => {
  const { container } = render(<Formula say="x" ms={400}><mi>x</mi></Formula>);
  expect(container.querySelector(".sc-fade")!.getAttribute("style")).toContain("400ms");
});
