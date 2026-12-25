// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { Frame } from "./frame";

// jsdom has no window size, so the wide menu needs a yes here.
beforeEach(() => vi.stubGlobal("matchMedia", (q: string) => ({ matches: q.includes("min-width"), addEventListener() {}, removeEventListener() {} })));
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it("shows the search with its keys", () => {
  render(<Frame path="/" marked="/" />);
  expect(screen.getByRole("button", { name: "Search" }).textContent).toMatch(/K$/);
});

it("closes the menu to its signs, remembers that, and opens it again with the keyboard", async () => {
  render(<Frame path="/" marked="/" />);
  await userEvent.click(screen.getByRole("button", { name: "Close the menu" }));
  expect(screen.queryByText("Chapters")).toBeNull();
  for (const name of ["Course", "Practice", "Words", "Progress"]) expect(screen.getByRole("link", { name })).toBeTruthy();
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Open the menu" }));
  expect(localStorage.getItem("plainly.menu")).toBe("small");
  await userEvent.keyboard("{Control>}b{/Control}");
  expect(screen.getByText("Chapters")).toBeTruthy();
  expect(localStorage.getItem("plainly.menu")).toBe("large");
});
