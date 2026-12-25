import { useSyncExternalStore } from "react";

/** A short answer to an action. `undo` puts back what the action changed. */
export interface Notice { id: number; text: string; undo?: () => void }

let now: Notice | null = null, timer: ReturnType<typeof setTimeout> | undefined, id = 0;
const listeners = new Set<() => void>();
const show = (next: Notice | null) => { now = next; listeners.forEach((f) => f()); };

/** The message waits while the reader points at it or stands on its button. */
export const hold = () => clearTimeout(timer);
export const release = () => { hold(); if (now) timer = setTimeout(() => show(null), now.undo ? 10_000 : 5000); };
export function notify(text: string, undo?: () => void) { show({ id: ++id, text, undo }); release(); }
export const dismiss = () => { hold(); show(null); };

export const useNotice = () => useSyncExternalStore((f) => { listeners.add(f); return () => listeners.delete(f); }, () => now, () => null);
