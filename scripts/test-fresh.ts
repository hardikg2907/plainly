import { vi } from "vitest";

// Files share one page, so what an earlier file left behind goes away before the next one loads the app.
vi.resetModules();
vi.useRealTimers();
vi.unstubAllGlobals();
vi.restoreAllMocks();
if (typeof document !== "undefined") {
  localStorage.clear();
  sessionStorage.clear();
  document.body.replaceChildren();
  document.head.replaceChildren();
  for (const e of [document.documentElement, document.body]) for (const a of [...e.attributes]) e.removeAttribute(a.name);
  history.replaceState(null, "", "/");
}
