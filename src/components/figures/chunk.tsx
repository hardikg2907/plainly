import { box, line, mark, soft } from "../figure-frames";
import { SETTLE, type Move } from "../move";

export const small = <><rect x="9" y="5" width="30" height="10" rx="1.5" /><rect x="9" y="19" width="30" height="10" rx="1.5" className={mark} /><rect x="9" y="33" width="30" height="10" rx="1.5" /></>;

// One page, cut into three pieces. The marked lines stay together.
export const large = (
  <>
    <g data-n="c0"><rect className="fill-hero" x="60" y="8" width="210" height="48" rx="4"/><path {...soft} d="M78 24h172"/><path {...soft} d="M78 40h130"/></g>
    <g data-n="c1"><rect strokeWidth="2" className={box} x="60" y="66" width="210" height="48" rx="4"/><path strokeWidth="3" className={line} d="M78 82h150"/><path strokeWidth="3" className={line} d="M78 98h174"/></g>
    <g data-n="c2"><rect className="fill-hero" x="60" y="124" width="210" height="48" rx="4"/><path {...soft} d="M78 140h172"/><path {...soft} d="M78 156h96"/></g>
    <g data-n="x0" opacity="0"><path strokeWidth="3" className={line} d="M30 61h270"/></g>
    <g data-n="x1" opacity="0"><path strokeWidth="3" className={line} d="M30 119h270"/></g>
  </>
);

export const moves: Move[] = [
  { n: "c0", k: [{ transform: "translateY(10px)" }, { transform: "translateY(10px)", offset: 0.42 }, { transform: "none" }], ms: 1500, ease: SETTLE },
  { n: "c1", k: [{ transform: "translateY(0px)" }, { transform: "translateY(0px)", offset: 0.42 }, { transform: "none" }], ms: 1500, ease: SETTLE },
  { n: "c2", k: [{ transform: "translateY(-10px)" }, { transform: "translateY(-10px)", offset: 0.42 }, { transform: "none" }], ms: 1500, ease: SETTLE },
  { n: "x0", k: [{ transform: "scaleX(0)", opacity: 1 }, { transform: "none", opacity: 1, offset: 0.28 }, { transform: "none", opacity: 1, offset: 0.7 }, { transform: "none", opacity: 0 }], ms: 860, at: 120, ease: "cubic-bezier(.7,0,.3,1)", from: "0 50%" },
  { n: "x1", k: [{ transform: "scaleX(0)", opacity: 1 }, { transform: "none", opacity: 1, offset: 0.28 }, { transform: "none", opacity: 1, offset: 0.7 }, { transform: "none", opacity: 0 }], ms: 860, at: 380, ease: "cubic-bezier(.7,0,.3,1)", from: "0 50%" },
];
