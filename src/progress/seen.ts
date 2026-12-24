import { useState } from "react";

const KEY = "plainly.seen";
/** What Today showed last time, so that only a change moves. It has its own key, because it is not progress. */
export interface Seen { lessons: string[]; score: number }

export function readSeen(): Seen {
  try {
    const x = JSON.parse(localStorage.getItem(KEY) ?? "null") as Partial<Seen> | null;
    return {
      lessons: Array.isArray(x?.lessons) ? x.lessons.filter((i) => typeof i === "string") : [],
      score: typeof x?.score === "number" && x.score >= 0 && x.score <= 100 ? x.score : 0,
    };
  } catch {
    return { lessons: [], score: 0 };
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
/** The value from before this visit. It stays the same while the page is open. */
export const useSeen = () => useState(readSeen)[0];
