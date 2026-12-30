// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { PATHS } from "../../scripts/agents";
import Settings from "@/frame/settings";
import { Saved } from "@/lesson/what-you-have";
import * as store from "@/lib/store";
import { ROUTES } from "@/routes";
import { ACTION_ENTRIES } from "@/search/actions";
import Home from "@/views/home";

// A build without the keys has no login, and every word is as it was.
vi.mock("@/lib/login", () => ({ LOGIN: false }));

beforeEach(() => { vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener() {}, removeEventListener() {} })); store.replaceAll(store.empty()); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it("has no page, search action or link for it", () => {
  const pages = ["/privacy", "/terms", "/signed-in"];
  for (const path of pages) {
    expect(PATHS).not.toContain(path);
    expect(ROUTES.map((r) => r.path)).not.toContain(path);
  }
  expect(ACTION_ENTRIES.map((e) => e.title).join()).not.toMatch(/Sign/);
});

it("keeps the last line of the first page", () => {
  render(<Home />);
  expect(document.querySelector("footer")!.textContent).toBe("Plainly is free, with no account. Your progress stays in your browser.");
});

it("keeps the settings and the end of a lesson", () => {
  render(<Settings path="/" open onOpenChange={() => {}} onClosed={() => {}} />);
  expect(screen.getByText("It lives only in this browser. Export a file to keep a copy, or to move to another computer.")).toBeTruthy();
  expect(document.body.textContent).not.toMatch(/Sign|account/);
  cleanup();
  const { container } = render(<Saved />);
  expect(container.textContent).toBe("Saved in this browser.");
  expect(container.querySelector("button")).toBeNull();
});
