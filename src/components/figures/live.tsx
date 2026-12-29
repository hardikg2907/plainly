import { box, line, mark, soft } from "../figure-frames";
import { IN_OUT, type Move, SETTLE } from "../move";

// Days of quality over a line, and a window on the last 7 of them that has dropped under it.
export const small = <><path d="M4 27h40" /><rect x="26" y="29" width="18" height="14" rx="2" className={mark} /><path d="M8 17h0M15 12h0M22 20h0M31 34h0M39 38h0" strokeWidth="4.5" /></>;

/** The height of each day in the drawing. The line stands at 120. */
const DAYS = [70, 62, 78, 68, 84, 66, 74, 72, 124, 140, 128, 150, 142, 146];
/** The mean height of 7 days, from each first day. Only the last one is under the line. */
const MEANS = DAYS.slice(6).map((_, first) => DAYS.slice(first, first + 7).reduce((a, b) => a + b) / 7);
const LAST = MEANS.length - 1;

export const large = (
  <>
    <path d="M20 120h290" strokeWidth="2.5" className={line} />
    <rect data-n="week" x="160" y="52" width="140" height="112" rx="4" className={box} />
    <path d={DAYS.map((y, i) => `M${30 + 20 * i} ${y}h0`).join("")} strokeWidth="7" {...soft} />
    <path data-n="mean" d={`M172 ${MEANS[LAST]}h116`} strokeWidth="3.5" className={line} />
    <path data-n="bell" d="M284 34a10 10 0 0 1 20 0c0 9 3 11 3 11h-26s3-2 3-11M290 50h8" strokeWidth="2.5" className={line} />
  </>
);

/** The window goes on one day at a time, and its mean goes with it. */
const slide = (mean: boolean) => MEANS.map((m, i) => ({ transform: `translate(${20 * (i - LAST)}px, ${mean ? m - MEANS[LAST]! : 0}px)` }));
export const moves: Move[] = [
  { n: "week", k: slide(false), ms: 1800, ease: IN_OUT },
  { n: "mean", k: slide(true), ms: 1800, ease: IN_OUT },
  { n: "bell", k: [{ transform: "scale(0)" }, { transform: "none" }], ms: 400, at: 1800, ease: SETTLE, from: "box" },
];
