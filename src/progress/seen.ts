import { useState } from "react";

const KEY = "plainly.seen";
/** The two counts that the reader saw last time, so that only a change moves. It has its own key, because it is not progress. */
export interface Seen { finished: number; remembered: number }

const number = (x: unknown) => (typeof x === "number" && x >= 0 ? x : 0);
export function readSeen(): Seen {
  try {
    const x = JSON.parse(localStorage.getItem(KEY) ?? "null") as Partial<Seen> | null;
    return { finished: number(x?.finished), remembered: number(x?.remembered) };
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
/** The value from before this visit. It stays the same while the page is open. */
export const useSeen = () => useState(readSeen)[0];
