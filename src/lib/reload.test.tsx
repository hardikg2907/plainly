// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { type ComponentType, lazy, Suspense } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const reload = vi.fn();
const listeners: [string, EventListener][] = [];

/** A new import of the modules stands for a new page. The session storage stays, as it does in a tab. */
async function page() {
  vi.resetModules();
  // The listeners of the page before this one go away with it.
  for (const [name, f] of listeners.splice(0)) window.removeEventListener(name, f);
  const lib = await import("./reload");
  const added = vi.spyOn(window, "addEventListener");
  lib.watchLoads();
  listeners.push(...(added.mock.calls as unknown as [string, EventListener][]));
  added.mockRestore();
  return lib;
}
/** What Vite does when an import() fails: it sends the error, and then the import rejects with it. */
function failLoad(error = new Error("gone")) {
  dispatchEvent(Object.assign(new Event("vite:preloadError"), { payload: error }));
  return error;
}
const offline = () => vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
const settle = () => new Promise((done) => setTimeout(done, 50));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.stubGlobal("location", { reload, hash: "" });
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  reload.mockClear();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  sessionStorage.clear();
});

it("does nothing until the failed file is in the reader's way", async () => {
  const tab = await page();
  const error = failLoad();
  expect(reload).not.toHaveBeenCalled();
  expect(tab.reloadFor(error)).toBe(true);
  expect(tab.reloadFor(error)).toBe(true);
  expect(reload).toHaveBeenCalledTimes(1);
});

it("does not reload for an error that is not a failed load", async () => {
  const tab = await page();
  failLoad();
  expect(tab.reloadFor(new Error("a bug"))).toBe(false);
  expect(reload).not.toHaveBeenCalled();
});

it("does not reload again when the file still fails after the reload", async () => {
  (await page()).reloadFor(failLoad());
  vi.advanceTimersByTime(5_000);
  const next = await page();
  expect(next.reloadFor(failLoad())).toBe(false);
  expect(reload).toHaveBeenCalledTimes(1);
});

it("can reload again for a later update", async () => {
  (await page()).reloadFor(failLoad());
  vi.advanceTimersByTime(3_600_000);
  (await page()).reloadFor(failLoad());
  expect(reload).toHaveBeenCalledTimes(2);
});

it("does not reload offline", async () => {
  offline();
  expect((await page()).reloadFor(failLoad())).toBe(false);
  expect(reload).not.toHaveBeenCalled();
});

it("does not reload when the browser blocks session storage", async () => {
  vi.stubGlobal("sessionStorage", { getItem: () => { throw new DOMException("blocked", "SecurityError"); }, clear: () => {} });
  expect((await page()).reloadFor(failLoad())).toBe(false);
  expect(reload).not.toHaveBeenCalled();
});

async function openPage(error: () => Error) {
  const { ErrorBoundary } = await import("@/components/error-boundary");
  const View = lazy(() => Promise.reject<{ default: ComponentType }>(error()));
  render(<ErrorBoundary><Suspense fallback="waiting"><View /></Suspense></ErrorBoundary>);
}

it("opening a page reloads for a failed load, with no error page", async () => {
  await page();
  await openPage(() => failLoad());
  await vi.waitFor(() => expect(reload).toHaveBeenCalledTimes(1));
  await settle();
  expect(screen.queryByRole("alert")).toBeNull();
});

it.each([["offline", () => { offline(); return failLoad(); }], ["for a code error", () => new Error("a bug")]])("opening a page %s shows the error page", async (_, error) => {
  await page();
  await openPage(error);
  expect(await screen.findByRole("alert")).toBeTruthy();
  expect(reload).not.toHaveBeenCalled();
});

type Dialog = [name: string, file: string, load: () => Promise<ComponentType>];
const dialogs: Dialog[] = [
  ["Search", "@/search/search-box", async () => { const { SearchButton, SearchDialog } = await import("@/components/search-dialog"); return () => <><SearchButton /><SearchDialog /></>; }],
  ["Settings", "@/frame/settings", async () => { const { Panels } = await import("@/frame/panels"), { SettingsButton } = await import("@/frame/settings-button"); return () => <><SettingsButton /><Panels path="/" /></>; }],
];

/** Renders a dialog button whose box fails to load with this error, and presses it. */
async function press([name, file, load]: Dialog, error: Error) {
  vi.doMock(file, () => ({ get default(): never { throw error; } }));
  const { ErrorBoundary } = await import("@/components/error-boundary");
  const Dialog = await load();
  render(<ErrorBoundary><Dialog /></ErrorBoundary>);
  fireEvent.click(screen.getByRole("button", { name }));
  await settle();
  return () => screen.queryByRole("button", { name });
}

it.each(dialogs)("%s reloads for a failed load, with no error page", async (...dialog) => {
  await page();
  const button = await press(dialog, failLoad());
  expect(reload).toHaveBeenCalledTimes(1);
  expect(button()).toBeTruthy();
  expect(screen.queryByRole("alert")).toBeNull();
});

it.each(dialogs)("%s leaves the page as it is offline", async (...dialog) => {
  offline();
  await page();
  const button = await press(dialog, failLoad());
  expect(reload).not.toHaveBeenCalled();
  expect(button()).toBeTruthy();
  expect(screen.queryByRole("alert")).toBeNull();
});

it.each(dialogs)("%s shows the error page when a reload did not help", async (...dialog) => {
  (await page()).reloadFor(failLoad());
  reload.mockClear();
  await page();
  await press(dialog, failLoad());
  expect(screen.getByRole("alert")).toBeTruthy();
  expect(reload).not.toHaveBeenCalled();
});
