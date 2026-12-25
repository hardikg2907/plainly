import { useSyncExternalStore } from "react";

const query = (q: string) => (typeof matchMedia === "function" ? matchMedia(q) : null);
/** The picture stands above its words. The same width as in lesson.css. */
export const STACKED = "(max-width: 899px)";
export function useMedia(q: string) {
  return useSyncExternalStore(
    (f) => {
      const m = query(q);
      m?.addEventListener("change", f);
      return () => m?.removeEventListener("change", f);
    },
    () => query(q)?.matches ?? false,
  );
}
