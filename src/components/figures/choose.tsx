import { box, dots, line, mark, soft } from "../figure-frames";
import { IN_OUT, type Move } from "../move";

// Three models as bars, and the limit that one of them passes.
export const small = <><path d="M5 42h38" /><rect x="9" y="28" width="7" height="14" /><rect x="21" y="14" width="7" height="28" className={mark} /><rect x="33" y="24" width="7" height="18" /><path d="M5 20h38" {...dots} /></>;

// One test set goes to each model, and a line marks what is good enough.
export const large = (
  <>
    <rect x="18" y="38" width="68" height="104" rx="4" />
    <path d="M30 56h44M30 72h44M30 88h44M30 104h44M30 120h28" {...soft} />
    <path d="M94 90h30M116 82l9 8-9 8" />
    <path d="M140 158h172" />
    <rect data-n="low0" x="150" y="96" width="18" height="62" />
    <rect data-n="low1" x="178" y="78" width="18" height="80" />
    <rect data-n="low2" x="206" y="84" width="18" height="74" />
    <rect x="234" y="34" width="18" height="124" rx="2" className={box} />
    <rect data-n="low4" x="262" y="90" width="18" height="68" />
    <rect data-n="low5" x="290" y="120" width="18" height="38" />
    <path data-n="limit" d="M140 56h172" {...dots} />
    <path data-n="pick" pathLength={1} d="M230 24h26" strokeWidth="3" className={line} />
  </>
);

const RISE = 1100;
/** A model gets pale when the limit passes the top of its bar, which stands this high over the floor. */
const under = (n: string, high: number): Move => {
  const at = (high / 102) * RISE;
  return { n, k: [{ opacity: 1 }, { opacity: 1, offset: at / 1900 }, { opacity: 0.25, offset: (at + 160) / 1900 }, { opacity: 0.25, offset: 0.82 }, { opacity: 1 }], ms: 1900, ease: "linear" };
};
/** Draws a line, and hides it until then, or its round end shows as a dot. */
const ink = (n: string, ms: number, at: number): Move => ({ n, k: [{ strokeDasharray: "0 1", opacity: 0 }, { opacity: 1, offset: 0.05 }, { strokeDasharray: "1 0", opacity: 1 }], ms, at, ease: IN_OUT });
export const moves: Move[] = [
  { n: "limit", k: [{ transform: "translateY(102px)" }, { transform: "none" }], ms: RISE, ease: "linear" },
  under("low0", 62),
  under("low1", 80),
  under("low2", 74),
  under("low4", 68),
  under("low5", 38),
  ink("pick", 360, RISE + 100),
];
