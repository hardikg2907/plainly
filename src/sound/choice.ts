import { useSyncExternalStore } from "react";

const KEY = "plainly.sounds";
/** What a reader hears who has not chosen yet. */
export const ON_AT_FIRST = false;

type Choice = "on" | "off";
const isChoice = (x: unknown): x is Choice => x === "on" || x === "off";
function read(): Choice | null {
  try {
    const x = localStorage.getItem(KEY);
    return isChoice(x) ? x : null;
  } catch {
    return null;
  }
}
/** It belongs to this computer and not to the progress, so an export does not hold it and "Start over" keeps it. */
let choice = read();
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((f) => f());

export const hasChosen = () => choice !== null;
export const isOn = () => (choice ? choice === "on" : ON_AT_FIRST);
export function choose(on: boolean) {
  choice = on ? "on" : "off";
  try { localStorage.setItem(KEY, choice); } catch { /* It still counts for this visit. */ }
  tell();
}
if (typeof window !== "undefined") window.addEventListener("storage", (e) => { if (e.key === KEY || e.key === null) { choice = isChoice(e.newValue) ? e.newValue : null; tell(); } });

/** Also for code outside React: calls `f` after each change. */
export const onChoice = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
export const useSounds = () => useSyncExternalStore(onChoice, isOn, () => ON_AT_FIRST);
