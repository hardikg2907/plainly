import { box, line, mark, soft } from "../figure-frames";
import { IN_OUT, SETTLE, type Move } from "../move";

export const small = <><path d="M6 8h22v9H11l-5 4z" /><path d="M42 18H22v9h15l5 4z" /><path d="M6 32h36v10H11l-5 4z" className={mark} /><path d="M11 37h24" className="stroke-primary-ink" /></>;

// A map with links. The way to the closest point touches only a few of them, and a wall keeps the other part out.
// A chat at the left, and one question on the right that needs none of it.
export const large = (
  <>
    <g data-n="b0"><path className="fill-hero" d="M12 14h110v38H24l-12 13z"/><path {...soft} d="M24 33h72"/></g>
    <g data-n="b1"><path className="fill-hero" d="M44 72h92v38h0v13l-12-13H44z"/><path {...soft} d="M58 91h60"/></g>
    <g data-n="b2"><path className="fill-hero" d="M12 126h90v34H24l-12 13z"/><path {...soft} d="M24 143h54"/></g>
    <g data-n="big"><path strokeWidth="2" className={box} d="M190 54h130v66H204l-14 15z"/></g>
    <g data-n="g0"><path strokeWidth="3" className={line} d="M206 76h96"/></g>
    <g data-n="g1"><path strokeWidth="3" className={line} d="M206 98h70"/></g>
  </>
);

export const moves: Move[] = [
  { n: "b0", k: [{ transform: "none", opacity: 1 }, { transform: "translate(170px,52px) scale(.5)", opacity: 0, offset: 0.5 }, { transform: "none", opacity: 0, offset: 0.82 }, { transform: "none", opacity: 1 }], ms: 1700, ease: IN_OUT, from: "box" },
  { n: "b1", k: [{ transform: "none", opacity: 1 }, { transform: "translate(150px,-4px) scale(.5)", opacity: 0, offset: 0.5 }, { transform: "none", opacity: 0, offset: 0.82 }, { transform: "none", opacity: 1 }], ms: 1700, at: 110, ease: IN_OUT, from: "box" },
  { n: "b2", k: [{ transform: "none", opacity: 1 }, { transform: "translate(180px,-56px) scale(.5)", opacity: 0, offset: 0.5 }, { transform: "none", opacity: 0, offset: 0.82 }, { transform: "none", opacity: 1 }], ms: 1700, at: 220, ease: IN_OUT, from: "box" },
  { n: "big", k: [{ transform: "scale(0)" }, { transform: "none" }], ms: 760, at: 620, ease: SETTLE, from: "190px 135px" },
  { n: "g0", k: [{ transform: "scaleX(0)" }, { transform: "none" }], ms: 300, at: 960, ease: "linear", from: "206px 50%" },
  { n: "g1", k: [{ transform: "scaleX(0)" }, { transform: "none" }], ms: 300, at: 1200, ease: "linear", from: "206px 50%" },
];
