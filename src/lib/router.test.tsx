// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { go, movement, usePath } from "./router";

afterEach(cleanup);
const Show = () => <p>{usePath()}</p>;

it("follows the address", async () => {
  location.hash = "/";
  render(<Show />);
  expect(screen.getByText("/")).toBeTruthy();
  await act(async () => { go("/words"); await new Promise((r) => setTimeout(r, 20)); });
  expect(screen.getByText("/words")).toBeTruthy();
});

it("steps into a lesson, steps out of it, and turns between other pages", () => {
  expect(movement("/", "/lesson/rag")).toBe("step-in");
  expect(movement("/lesson/rag", "/")).toBe("step-out");
  expect(movement("/", "/drills")).toBe("page");
  expect(movement("/lesson/rag", "/lesson/embed")).toBe("page");
});
