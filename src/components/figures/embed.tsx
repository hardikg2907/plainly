import { box, mark, soft } from "../figure-frames";
import { SETTLE, type Move } from "../move";

export const small = <><path d="M8 6v34h34" /><circle cx="17" cy="15" r="2.6" className={mark} /><circle cx="23" cy="20" r="2.6" className={mark} /><circle cx="16" cy="23" r="2.6" className={mark} /><circle cx="34" cy="31" r="2.6" /><circle cx="37" cy="14" r="2.6" /></>;

// A map of texts. The question stands between the texts that mean nearly the same.
export const large = (
  <>
    <path d="M22 8v154h298"/><path {...soft} strokeDasharray="1 6" d="M22 122h298M22 82h298M22 42h298M92 8v154M162 8v154M232 8v154"/>
    <g data-n="ring"><circle strokeWidth="2" className={box} cx="108" cy="64" r="44"/></g>
    <g data-n="n0"><circle className="fill-hero-mark stroke-hero-mark" cx="82" cy="48" r="5"/></g>
    <g data-n="n1"><circle className="fill-hero-mark stroke-hero-mark" cx="130" cy="42" r="5"/></g>
    <g data-n="n2"><circle className="fill-hero-mark stroke-hero-mark" cx="98" cy="92" r="5"/></g>
    <g data-n="n3"><circle className="fill-hero-mark stroke-hero-mark" cx="136" cy="82" r="5"/></g>
    <g data-n="far"><circle className="fill-hero" cx="242" cy="40" r="4.5"/><circle className="fill-hero" cx="268" cy="28" r="4.5"/><circle className="fill-hero" cx="298" cy="40" r="4.5"/><circle className="fill-hero" cx="252" cy="64" r="4.5"/><circle className="fill-hero" cx="276" cy="58" r="4.5"/><circle className="fill-hero" cx="206" cy="126" r="4.5"/><circle className="fill-hero" cx="230" cy="140" r="4.5"/><circle className="fill-hero" cx="238" cy="114" r="4.5"/><circle className="fill-hero" cx="52" cy="142" r="4.5"/><circle className="fill-hero" cx="66" cy="126" r="4.5"/><circle className="fill-hero" cx="300" cy="130" r="4.5"/></g>
    <g data-n="q"><circle className="fill-hero" cx="108" cy="64" r="6.5"/></g>
  </>
);

export const moves: Move[] = [
  { n: "q", k: [{ transform: "translate(150px,-90px)", opacity: 0 }, { transform: "none", opacity: 1 }], ms: 560, ease: "cubic-bezier(.5,0,.6,1)" },
  { n: "ring", k: [{ transform: "scale(0)" }, { transform: "none" }], ms: 800, at: 540, ease: SETTLE, from: "108px 64px" },
  { n: "n0", k: [{ transform: "scale(1)" }, { transform: "scale(2)", offset: 0.35 }, { transform: "scale(1)" }], ms: 420, at: 760, ease: "ease-out", from: "box" },
  { n: "n3", k: [{ transform: "scale(1)" }, { transform: "scale(2)", offset: 0.35 }, { transform: "scale(1)" }], ms: 420, at: 820, ease: "ease-out", from: "box" },
  { n: "n1", k: [{ transform: "scale(1)" }, { transform: "scale(2)", offset: 0.35 }, { transform: "scale(1)" }], ms: 420, at: 880, ease: "ease-out", from: "box" },
  { n: "n2", k: [{ transform: "scale(1)" }, { transform: "scale(2)", offset: 0.35 }, { transform: "scale(1)" }], ms: 420, at: 940, ease: "ease-out", from: "box" },
  { n: "far", k: [{ opacity: 1 }, { opacity: 0.3, offset: 0.6 }, { opacity: 1 }], ms: 1300, at: 540, ease: "ease" },
];
