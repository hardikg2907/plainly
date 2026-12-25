import { useSyncExternalStore } from "react";

const query = (q: string) => (typeof matchMedia === "function" ? matchMedia(q) : null);
/** The picture stands above its words. The same width as in lesson.css. */
export const STACKED = "(max-width: 899px)";
/** A laptop with little height, or a phone that is not tall. The same as `short` in index.css and the rule in lesson.css. */
export const SHORT = "(max-height: 779px), (max-height: 799px) and (max-width: 899px)";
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
