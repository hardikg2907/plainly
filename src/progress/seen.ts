import { useEffect, useState } from "react";
import type { Progress } from "@/lib/store";
import { doneLessons } from "./logic";

const KEY = "plainly.seen";
/** What the reader saw last time on the course page, so that only a change moves. It has its own key, because it is not progress. */
export interface Seen {
  finished: number;
  remembered: number;
  /** The finished lessons. Older data does not have them. */
  lessons?: string[];
}

const number = (x: unknown) => (typeof x === "number" && x >= 0 ? x : 0);
export function readSeen(): Seen {
  try {
    const saved = localStorage.getItem(KEY);
    if (!saved) return { finished: 0, remembered: 0, lessons: [] };
    const x = JSON.parse(saved) as Partial<Seen> | null;
    return { finished: number(x?.finished), remembered: number(x?.remembered), ...(Array.isArray(x?.lessons) ? { lessons: x.lessons.filter((l) => typeof l === "string") } : {}) };
  } catch {
    return { finished: 0, remembered: 0 };
  }
}
export function writeSeen(seen: Seen) {
  try {
    localStorage.setItem(KEY, JSON.stringify(seen));
  } catch {
    // Without storage the change shows again next time, which does no harm.
  }
}
export function forgetSeen() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing was saved in this case.
  }
}
/** The one lesson that was finished since the last visit. After an import there are many, and then none of them is news. */
export function freshLesson(p: Progress, seen: Seen) {
  const fresh = seen.lessons ? doneLessons(p).filter((l) => !seen.lessons!.includes(l.id)) : [];
  return fresh.length === 1 ? fresh[0]! : undefined;
}
const open = new Set<(change: (seen: Seen) => Seen) => void>();
/** For what another device did, because it is not news here. Call it just before the store changes, so that both show at once. */
export function changeSeen(change: (seen: Seen) => Seen) {
  writeSeen(change(readSeen()));
  open.forEach((set) => set(change));
}
/** The value from before this visit. While the page is open, only another device changes it. */
export function useSeen() {
  const [seen, set] = useState(readSeen);
  useEffect(() => { open.add(set); return () => { open.delete(set); }; }, []);
  return seen;
}
