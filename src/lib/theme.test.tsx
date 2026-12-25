// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ThemeButton } from "@/components/theme-button";
import { ThemeChoice } from "@/frame/theme-choice";

const system = (dark: boolean) => vi.stubGlobal("matchMedia", () => ({ matches: dark, addEventListener() {}, removeEventListener() {} }));
const root = document.documentElement;
beforeEach(() => { localStorage.clear(); delete root.dataset.theme; });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it("saves a choice that differs from the computer, and drops one that matches it", async () => {
  system(false);
  render(<ThemeButton />);
  await userEvent.click(screen.getByRole("button", { name: "Use dark mode" }));
  expect([root.dataset.theme, localStorage.getItem("plainly.theme")]).toEqual(["dark", "dark"]);
  await userEvent.click(screen.getByRole("button", { name: "Use light mode" }));
  expect([root.dataset.theme, localStorage.getItem("plainly.theme")]).toEqual([undefined, null]);
});

it("starts from the computer's theme and can go light", async () => {
  system(true);
  render(<ThemeButton />);
  await userEvent.click(screen.getByRole("button", { name: "Use light mode" }));
  expect(root.dataset.theme).toBe("light");
});

it("follows a change from another tab, and ignores other values", () => {
  system(false);
  render(<ThemeButton />);
  const change = (newValue: string | null) => act(() => { dispatchEvent(new StorageEvent("storage", { key: "plainly.theme", newValue })); });
  change("dark");
  expect(root.dataset.theme).toBe("dark");
  change("pink");
  expect(root.dataset.theme).toBeUndefined();
});

it("goes back to the theme of the computer after a choice by hand", async () => {
  system(true);
  render(<ThemeChoice />);
  await userEvent.click(screen.getByRole("radio", { name: "Light" }));
  expect([root.dataset.theme, localStorage.getItem("plainly.theme")]).toEqual(["light", "light"]);
  await userEvent.click(screen.getByRole("radio", { name: "As the computer" }));
  expect([root.dataset.theme, localStorage.getItem("plainly.theme")]).toEqual([undefined, null]);
  expect(screen.getByRole<HTMLInputElement>("radio", { name: "As the computer" }).checked).toBe(true);
});
