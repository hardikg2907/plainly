import { dayKey } from "@/lib/dates";
import { get } from "@/lib/store";

const KEY = "plainly.moment";
/** The day of the last moment. It is not progress, so it has its own key. The copy here works when the browser blocks the storage. */
let shown: string | null = null;

/** Did the reader not see the moment of today yet, in any tab? */
export function isWaiting(today = dayKey()) {
  if (shown === today) return false;
  try {
    return localStorage.getItem(KEY) !== today;
  } catch {
    return true;
  }
}
/** Today counts already, and its moment waits. */
export const isEarned = () => isWaiting() && get().activeDays.includes(dayKey());
export function markShown() {
  shown = dayKey();
  try {
    localStorage.setItem(KEY, shown);
  } catch {
    // The copy above still holds until this tab closes.
  }
}
export function forgetShown() {
  shown = null;
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing was saved in this case.
  }
}
