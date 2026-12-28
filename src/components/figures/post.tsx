import { box, line, mark } from "../figure-frames";
import { IN_OUT, type Move, SETTLE } from "../move";

// A question, a reply, and the mark where the reply ends.
export const small = <><rect x="4" y="8" width="28" height="12" rx="4" /><rect x="14" y="28" width="22" height="12" rx="4" /><rect x="40" y="28" width="5" height="12" rx="1" className={mark} /></>;

// A text that only runs on, and after training a reply with its end.
export const large = (
  <>
    <rect x="24" y="24" width="150" height="34" rx="12" />
    <path d="M36 41h104" />
    <g data-n="on"><path d="M148 41h42" strokeDasharray="3 5" /></g>
    <path data-n="down" pathLength={1} d="M165 76v28M159 98l6 7 6-7" />
    <rect x="70" y="124" width="190" height="42" rx="12" strokeWidth="2" className={box} />
    <path data-n="reply" d="M86 145h132" strokeWidth="3" className={line} />
    <rect data-n="end" x="276" y="128" width="30" height="34" rx="4" className={mark} />
  </>
);

export const moves: Move[] = [
  { n: "on", k: [{ transform: "translateX(-34px)", opacity: 0 }, { transform: "none", opacity: 1 }], ms: 620, ease: "linear" },
  { n: "down", k: "draw", ms: 320, at: 560, ease: IN_OUT },
  { n: "reply", k: [{ transform: "scaleX(0)" }, { transform: "none" }], ms: 620, at: 860, ease: "steps(6)", from: "0 50%" },
  { n: "end", k: [{ transform: "translateY(-34px)", opacity: 0 }, { transform: "none", opacity: 1 }], ms: 620, at: 1480, ease: SETTLE },
];
