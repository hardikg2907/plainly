import { STILL } from "@/lib/media";

/** One part of a drawing moves. `n` names it in the drawing as `data-n`. "draw" draws its line, which needs pathLength 1. */
export interface Move { n: string; k: Keyframe[] | "draw"; ms: number; at?: number; ease?: string; /** The fixed point: "box" is the middle of the part, and "x y" is a place in the drawing. */ from?: string; times?: number }

export const OUT = "cubic-bezier(.2,.8,.2,1)", IN_OUT = "cubic-bezier(.65,0,.25,1)";
/** Goes a little too far and settles, for a part that drops into its place. */
export const SETTLE = "linear(0,.009,.035 2.1%,.141 4.4%,.723 12.9%,.938 16.7%,1.017,1.077,1.121,1.149 24.3%,1.159,1.163,1.161,1.154 29.9%,1.129 32.8%,1.051 39.6%,1.017 43.1%,.991,.977 51%,.974 53.8%,.975 57.1%,.997 69.8%,1.003 76.9%,1)";

const busy = new WeakMap<Element, number>();
/** Plays a drawing once. A second call while it plays does nothing. */
export function play(root: Element, moves: readonly Move[]) {
  const now = performance.now();
  if (matchMedia(STILL).matches || !root.animate || (busy.get(root) ?? 0) > now) return;
  let end = 0;
  for (const { n, k, ms, at = 0, ease = OUT, from, times = 1 } of moves) {
    end = Math.max(end, at + ms * times);
    for (const part of root.querySelectorAll<SVGElement>(`[data-n="${n}"]`)) {
      if (from) {
        const place = from.includes("px");
        part.style.transformBox = place ? "view-box" : "fill-box";
        part.style.transformOrigin = from === "box" ? "center" : from;
      }
      const targets = k === "draw" && part.tagName === "g" ? [...part.children] : [part];
      for (const t of targets) t.animate(k === "draw" ? [{ strokeDasharray: "0 1" }, { strokeDasharray: "1 0" }] : k, { duration: ms, delay: at, easing: ease, fill: "backwards", iterations: times });
    }
  }
  busy.set(root, now + end);
}
