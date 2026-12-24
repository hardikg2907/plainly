// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { lazy, Suspense } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const reload = vi.fn();

/** A new import of the modules stands for a new page. The session storage stays, as it does in a tab. */
async function page() {
  vi.resetModules();
  const lib = await import("./reload");
  const added = vi.spyOn(window, "addEventListener");
  lib.watchLoads();
  const listener = added.mock.calls.find(([name]) => String(name) === "vite:preloadError")![1] as () => void;
  added.mockRestore();
  // Only this page's listener runs, not those of the pages before it.
  window.removeEventListener("vite:preloadError", listener);
  return { ...lib, fail: listener };
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.stubGlobal("location", { reload, hash: "" });
});
afterEach(() => {
  cleanup();
  reload.mockClear();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  sessionStorage.clear();
  vi.useRealTimers();
});

it("reloads once, however many files fail", async () => {
  const tab = await page();
  tab.fail();
  tab.fail();
  expect(reload).toHaveBeenCalledTimes(1);
  expect(tab.reloading()).toBe(true);
});

it("does not reload again when the file still fails after the reload", async () => {
  (await page()).fail();
  vi.advanceTimersByTime(5_000);
  const next = await page();
  next.fail();
  expect(reload).toHaveBeenCalledTimes(1);
  expect(next.reloading()).toBe(false);
});

it("can reload again for a later update", async () => {
  (await page()).fail();
  vi.advanceTimersByTime(3_600_000);
  (await page()).fail();
  expect(reload).toHaveBeenCalledTimes(2);
});

it("does not reload offline", async () => {
  vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
  const tab = await page();
  tab.fail();
  expect(reload).not.toHaveBeenCalled();
  expect(tab.reloading()).toBe(false);
});

it("does not reload when the browser blocks session storage", async () => {
  vi.stubGlobal("sessionStorage", { getItem: () => { throw new DOMException("blocked", "SecurityError"); } });
  (await page()).fail();
  expect(reload).not.toHaveBeenCalled();
});

it("shows the error page only when no reload is on the way", async () => {
  for (const online of [true, false]) {
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(online);
    const tab = await page();
    const { ErrorBoundary } = await import("@/components/error-boundary");
    const View = lazy(() => {
      tab.fail();
      return Promise.reject<{ default: () => null }>(new Error("gone"));
    });
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(<ErrorBoundary><Suspense fallback="waiting"><View /></Suspense></ErrorBoundary>);
    if (online) {
      await new Promise((done) => setTimeout(done, 50));
      expect(screen.queryByRole("alert")).toBeNull();
    } else expect(await screen.findByRole("alert")).toBeTruthy();
    cleanup();
  }
});
