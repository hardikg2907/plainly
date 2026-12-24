import { saveFailed } from "./store";

const KEY = "plainly.reloaded";
/** A file that fails this soon after a reload is not helped by another one. */
const SOON = 60_000;
let pending = false;
/** True once this page is on its way out. */
export const reloading = () => pending;

/** A new build removes the old files, so a tab from before it needs the new page. */
function reloadOnce() {
  // A reload would drop writing that the browser could not save.
  if (pending || !navigator.onLine || saveFailed) return;
  try {
    if (Date.now() - Number(sessionStorage.getItem(KEY)) < SOON) return;
    sessionStorage.setItem(KEY, String(Date.now()));
  } catch {
    // Without a marker, a file that is really missing would reload the page for ever.
    return;
  }
  pending = true;
  location.reload();
}

// Vite sends this before the failed import() rejects. The event is not cancelled, because the import would then give nothing and still break the page.
export const watchLoads = () => addEventListener("vite:preloadError", reloadOnce);
