import { useSyncExternalStore } from "react";

const KEY = "plainly.menu";
const listeners = new Set<() => void>();
// Storage can be blocked. Then the choice holds until the page closes.
let small = (() => { try { return localStorage.getItem(KEY) === "small"; } catch { return false; } })();

export const useSmallMenu = () => useSyncExternalStore((f) => { listeners.add(f); return () => listeners.delete(f); }, () => small, () => false);
export function toggleMenu() {
  small = !small;
  try { localStorage.setItem(KEY, small ? "small" : "large"); } catch { /* see above */ }
  for (const f of listeners) f();
}
