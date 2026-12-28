import { box, line, mark, soft } from "../figure-frames";
import { IN_OUT, type Move } from "../move";

export const small = <><rect x="7" y="7" width="20" height="26" rx="2" /><path d="M12 14h10M12 20h10M12 26h6" /><path d="M27 20h6v14" /><rect x="26" y="34" width="15" height="8" rx="2" className={mark} /></>;

// The help pages. The right one goes to the model together with the question, and the answer uses it.
export const large = (
  <>
    <g data-n="p2"><rect className="fill-hero" x="32" y="10" width="82" height="122" rx="4"/></g>
    <g data-n="p1"><rect className="fill-hero" x="20" y="24" width="82" height="122" rx="4"/></g>
    <g data-n="p0"><rect className="fill-hero" x="8" y="40" width="82" height="130" rx="4"/><path {...soft} d="M20 56h40"/><path {...soft} d="M20 72h58"/><path {...soft} d="M20 88h48"/><path {...soft} d="M20 140h56"/><path {...soft} d="M20 154h40"/></g>
    <g data-n="hit"><path strokeWidth="3" className={line} d="M20 106h58"/><path strokeWidth="3" className={line} d="M20 121h42"/></g>
    <rect className="fill-hero" x="158" y="72" width="60" height="60" rx="4"/><rect className="fill-hero" x="174" y="88" width="28" height="28" rx="2"/><path d="M170 72v-7M188 72v-7M206 72v-7M170 132v7M188 132v7M206 132v7"/><rect strokeWidth="2" className={box} x="252" y="62" width="70" height="80" rx="4"/>
    <g data-n="t0"><path strokeWidth="3" className={line} d="M264 80h46"/></g>
    <g data-n="t1"><path strokeWidth="3" className={line} d="M264 96h34"/></g>
    <g data-n="t2"><path {...soft} d="M264 112h46"/></g>
    <g data-n="t3"><path {...soft} d="M264 126h24"/></g>
  </>
);

export const moves: Move[] = [
  { n: "hit", k: [{ transform: "none" }, { transform: "translate(120px,-12px)", offset: 0.6 }, { transform: "translate(134px,-12px) scale(.2)", opacity: 0, offset: 0.78 }, { transform: "none", opacity: 0, offset: 0.79 }, { transform: "none", opacity: 1 }], ms: 1300, ease: IN_OUT },
  { n: "t0", k: [{ transform: "scaleX(0)" }, { transform: "none" }], ms: 260, at: 900, ease: "linear", from: "0 50%" },
  { n: "t1", k: [{ transform: "scaleX(0)" }, { transform: "none" }], ms: 260, at: 1070, ease: "linear", from: "0 50%" },
  { n: "t2", k: [{ transform: "scaleX(0)" }, { transform: "none" }], ms: 260, at: 1240, ease: "linear", from: "0 50%" },
  { n: "t3", k: [{ transform: "scaleX(0)" }, { transform: "none" }], ms: 260, at: 1410, ease: "linear", from: "0 50%" },
];
