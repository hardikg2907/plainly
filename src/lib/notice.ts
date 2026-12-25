import { useSyncExternalStore } from "react";

/** A short answer to an action. `undo` puts back what the action changed. */
export interface Notice { id: number; text: string; undo?: () => void; /** Comes when the page stands still again. */ late?: boolean; /** On its way out. */ leaves?: true }
/** The same as `--quick` in index.css. */
const QUICK = 120;

let now: Notice | null = null, timer: ReturnType<typeof setTimeout> | undefined, id = 0;
const listeners = new Set<() => void>();
/** It leaves in front of the reader, so it does not look like a fault. */
const leave = () => { if (!now) return; show({ ...now, leaves: true }); timer = setTimeout(() => show(null), QUICK); };
const show = (next: Notice | null) => { now = next; listeners.forEach((f) => f()); };

/** The message waits while the reader points at it or stands on its button. */
export const hold = () => { if (!now?.leaves) clearTimeout(timer); };
export const release = () => { if (now?.leaves) return; hold(); if (now) timer = setTimeout(leave, now.undo ? 10_000 : 5000); };
/** `late`: the same press also closes a dialog or changes the page, and only one place moves at a time. */
export function notify(text: string, undo?: () => void, late?: boolean) { clearTimeout(timer); show({ id: ++id, text, undo, late }); release(); }
export const dismiss = () => { clearTimeout(timer); leave(); };

export const useNotice = () => useSyncExternalStore((f) => { listeners.add(f); return () => listeners.delete(f); }, () => now, () => null);
