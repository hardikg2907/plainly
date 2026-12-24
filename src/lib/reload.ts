import { saveFailed } from "./store";

const KEY = "plainly.reloaded";
/** A file that fails this soon after a reload is not helped by another one. */
const SOON = 60_000;
let pending = false;
/** True once this page is on its way out. */
export const reloading = () => pending;

const failed = new Set<unknown>();

/**
 * A new build removes the old files, so a tab from before it needs the new page.
 * Call this when an error is in the reader's way. It answers true when the page is about to reload.
 */
export function reloadFor(error: unknown) {
  // Only a failed load can be helped, and a reload would drop writing that the browser could not save.
  if (pending || !failed.has(error) || !navigator.onLine || saveFailed) return pending;
  try {
    if (Date.now() - Number(sessionStorage.getItem(KEY)) < SOON) return false;
    sessionStorage.setItem(KEY, String(Date.now()));
  } catch {
    // Without a marker, a file that is really missing would reload the page for ever.
    return false;
  }
  pending = true;
  location.reload();
  return true;
}

// Vite sends this for background loads too, so it only remembers the error.
// The event is not cancelled, because the import would then give nothing and still break the page.
export const watchLoads = () => addEventListener("vite:preloadError", (e) => failed.add((e as Event & { payload: unknown }).payload));
