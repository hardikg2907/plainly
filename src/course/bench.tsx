import { line, soft } from "@/components/figure-frames";
import type { Move } from "@/components/move";

/** Broken code with its marked line, and next to it a list of what works. A narrow plate shows only the code. */
export const art = (
  <>
    <rect className="fill-hero" x="8" y="8" width="330" height="164" rx="4"/><path {...soft} d="M26 32h120"/><path {...soft} d="M44 56h210"/><path {...soft} d="M44 80h150"/><path {...soft} d="M44 128h176"/><path {...soft} d="M26 152h90"/>
    <g data-n="bug"><path strokeWidth="3" className={line} d="M62 104h190"/><path className={line} pathLength={1} strokeWidth="2.4" d="M62 114q6-7 12 0t12 0 12 0 12 0 12 0 12 0 12 0 12 0 12 0 12 0 12 0 12 0 12 0 12 0 12 0"/></g>
    <rect className="fill-hero" x="380" y="8" width="330" height="164" rx="4"/><rect className="fill-hero" x="402" y="30" width="26" height="26" rx="6"/><path {...soft} d="M446 43h196"/>
    <g data-n="t0"><path strokeWidth="3" className={line} pathLength={1} d="M408 43l5 6 10-12"/></g>
    <rect className="fill-hero" x="402" y="76" width="26" height="26" rx="6"/><path {...soft} d="M446 89h150"/>
    <g data-n="t1"><path strokeWidth="3" className={line} pathLength={1} d="M408 89l5 6 10-12"/></g>
    <rect className="fill-hero" x="402" y="122" width="26" height="26" rx="6"/><path {...soft} d="M446 135h220"/>
    <g data-n="t2"><path strokeWidth="3" className={line} pathLength={1} d="M408 135l5 6 10-12"/></g>
  </>
);

export const moves: Move[] = [
  { n: "bug", k: [{ transform: "none" }, { transform: "translateX(-7px)" }, { transform: "translateX(6px)" }, { transform: "translateX(-4px)" }, { transform: "translateX(3px)" }, { transform: "none" }], ms: 460, ease: "linear" },
  { n: "t0", k: "draw", ms: 280, at: 620 },
  { n: "t1", k: "draw", ms: 280, at: 880 },
  { n: "t2", k: "draw", ms: 280, at: 1140 },
];
