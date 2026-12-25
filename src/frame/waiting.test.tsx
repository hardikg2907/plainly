// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { Waiting } from "./waiting";

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { cleanup(); vi.useRealTimers(); });
const line = () => document.querySelector("[data-wait-line]");
const text = () => screen.getByRole("status").textContent;
const pass = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });

it("shows nothing for a page that is there at once", () => {
  const { rerender } = render(<Waiting busy />);
  pass(190);
  expect(line()).toBeNull();
  rerender(<Waiting busy={false} />);
  pass(2000);
  expect([line(), text()]).toEqual([null, ""]);
});

it("shows a line, then says it in words, and takes both away when the page is there", () => {
  const { rerender } = render(<Waiting busy />);
  pass(210);
  expect([Boolean(line()), text()]).toEqual([true, ""]);
  pass(800);
  expect([Boolean(line()), text()]).toEqual([true, "The page is loading."]);
  rerender(<Waiting busy={false} />);
  expect([line(), text()]).toEqual([null, ""]);
});
