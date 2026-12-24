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

/** Choosing what the computer already uses removes the choice, so the site follows the computer again. */
export function setTheme(theme: Theme) {
  const system: Theme = typeof matchMedia === "function" && matchMedia(DARK).matches ? "dark" : "light";
  const next = theme === system ? null : theme;
  show(next);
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
