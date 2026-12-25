import { useSyncExternalStore } from "react";

const query = (q: string) => (typeof matchMedia === "function" ? matchMedia(q) : null);
/** The picture stands above its words. The same width as in lesson.css. */
export const STACKED = "(max-width: 899px)";
/** A laptop with little height, or a phone that is not tall. The same as `short` in index.css and the rule in lesson.css. */
export const SHORT = "(max-height: 779px), (max-height: 799px) and (max-width: 899px)";
/** The side menu stands next to the page. */
export const WIDE = "(min-width: 900px)";
/** The reader asked for less movement. */
export const STILL = "(prefers-reduced-motion: reduce)";
/** A finger is the main pointer, so a focused text field opens a keyboard over the page. */
export const isTouch = () => query("(pointer: coarse)")?.matches ?? false;
export const isWide = () => query(WIDE)?.matches ?? false;
export function useMedia(q: string) {
  return useSyncExternalStore(
    (f) => {
      const m = query(q);
      m?.addEventListener("change", f);
      return () => m?.removeEventListener("change", f);
    },
    () => query(q)?.matches ?? false,
    () => false,
  );
}
