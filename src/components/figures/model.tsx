import { box, dots, mark, soft } from "../figure-frames";
import { IN_OUT, SETTLE, type Move } from "../move";

export const small = <><path d="M6 38h36" /><rect x="8" y="12" width="7" height="26" className={mark} /><rect x="19" y="24" width="7" height="14" /><rect x="30" y="31" width="7" height="7" /></>;

// A text with one open place, and the likely words for it. The tallest bar is taken.
export const large = (
  <>
    <rect className="fill-hero" x="8" y="34" width="136" height="112" rx="4"/><path {...soft} d="M22 54h34"/><path {...soft} d="M64 54h60"/><path {...soft} d="M22 74h52"/><path {...soft} d="M82 74h44"/><path {...soft} d="M22 94h28"/><rect {...dots} x="58" y="84" width="70" height="20" rx="4"/>
    <g data-n="w"><rect strokeWidth="2" className={box} x="58" y="84" width="70" height="20" rx="4"/></g>
    <path d="M180 166h140"/>
    <g data-n="b0"><rect strokeWidth="2" className={box} x="190" y="34" width="24" height="132" rx="2"/></g>
    <g data-n="b1"><rect className="fill-hero" x="223" y="92" width="24" height="74" rx="2"/></g>
    <g data-n="b2"><rect className="fill-hero" x="256" y="124" width="24" height="42" rx="2"/></g>
    <g data-n="b3"><rect className="fill-hero" x="289" y="147" width="24" height="19" rx="2"/></g>
  </>
);

export const moves: Move[] = [
  { n: "b0", k: [{ transform: "scaleY(0)" }, { transform: "none" }], ms: 700, ease: SETTLE, from: "50% 100%" },
  { n: "b1", k: [{ transform: "scaleY(0)" }, { transform: "none" }], ms: 700, at: 70, ease: SETTLE, from: "50% 100%" },
  { n: "b2", k: [{ transform: "scaleY(0)" }, { transform: "none" }], ms: 700, at: 140, ease: SETTLE, from: "50% 100%" },
  { n: "b3", k: [{ transform: "scaleY(0)" }, { transform: "none" }], ms: 700, at: 210, ease: SETTLE, from: "50% 100%" },
  { n: "w", k: [{ transform: "translate(108px,-60px) scale(.35,1.2)", opacity: 0 }, { transform: "translate(108px,-60px) scale(.35,1.2)", opacity: 1, offset: 0.12 }, { transform: "none", opacity: 1 }], ms: 700, at: 760, ease: IN_OUT },
];
