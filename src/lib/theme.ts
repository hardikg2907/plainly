import { useSyncExternalStore } from "react";
import { useMedia } from "./media";

export type Theme = "light" | "dark";
const KEY = "plainly.theme";
const DARK = "(prefers-color-scheme: dark)";
const isTheme = (x: unknown): x is Theme => x === "light" || x === "dark";

const listeners = new Set<() => void>();
const chosen = () => { const t = document.documentElement.dataset.theme; return isTheme(t) ? t : null; };

function show(theme: Theme | null) {
  if (theme) document.documentElement.dataset.theme = theme;
  else delete document.documentElement.dataset.theme;
  listeners.forEach((f) => f());
}

/** The browser fades a picture of the old theme into the new one, so each colour changes at the same time. */
function fade(change: () => void) {
  if (typeof document.startViewTransition !== "function" || matchMedia("(prefers-reduced-motion: reduce)").matches) return change();
  const root = document.documentElement;
  root.dataset.fading = "";
  const done = () => { delete root.dataset.fading; };
  document.startViewTransition(change).finished.then(done, done);
}

/** Choosing what the computer already uses removes the choice, so the site follows the computer again. */
export function setTheme(theme: Theme) {
  const system: Theme = typeof matchMedia === "function" && matchMedia(DARK).matches ? "dark" : "light";
  const next = theme === system ? null : theme;
  fade(() => show(next));
  try {
    if (next) localStorage.setItem(KEY, next);
    else localStorage.removeItem(KEY);
  } catch { /* The theme still changes for this visit. */ }
}

const onStorage = (e: StorageEvent) => { if (e.key === KEY || e.key === null) show(isTheme(e.newValue) ? e.newValue : null); };
const subscribe = (f: () => void) => {
  if (!listeners.size) addEventListener("storage", onStorage);
  listeners.add(f);
  return () => {
    listeners.delete(f);
    if (!listeners.size) removeEventListener("storage", onStorage);
  };
};

export function useTheme(): Theme {
  const system = useMedia(DARK) ? "dark" : "light";
  return useSyncExternalStore(subscribe, chosen) ?? system;
}
