import { box, line, mark, soft } from "../figure-frames";
import { IN_OUT, SETTLE, type Move } from "../move";

export const small = <><path d="M10 12l12 8 14 6M10 12l2 17 13 11 11-14M22 20L12 29M22 20l3 20M22 20L38 9l-2 17" /><g className="fill-background"><circle cx="12" cy="29" r="2.4" /><circle cx="25" cy="40" r="2.4" /><circle cx="38" cy="9" r="2.4" /></g><path d="M10 12l12 8 14 6" className="stroke-primary-ink" strokeWidth="2.6" /><circle cx="10" cy="12" r="2.6" className={mark} /><circle cx="22" cy="20" r="2.6" className={mark} /><circle cx="36" cy="26" r="3.4" className={mark} /></>;
export const large = (
  <>
    <path {...soft} d="M24 30L70 52 58 104 24 138M70 52L112 26 160 40M58 104L104 88 112 26M58 104L96 148 24 138M96 148L148 128 104 88 160 40M148 128L198 146M160 40L204 78 148 128M198 146L204 78"/><circle className="fill-hero" cx="58" cy="104" r="4.5"/><circle className="fill-hero" cx="24" cy="138" r="4.5"/><circle className="fill-hero" cx="112" cy="26" r="4.5"/><circle className="fill-hero" cx="160" cy="40" r="4.5"/><circle className="fill-hero" cx="96" cy="148" r="4.5"/><circle className="fill-hero" cx="198" cy="146" r="4.5"/><circle className="fill-hero" cx="204" cy="78" r="4.5"/>
    <g data-n="way"><path strokeWidth="3" className={line} pathLength={1} d="M24 30L70 52 104 88 148 128"/></g>
    <g data-n="goal"><circle strokeWidth="2" className={box} cx="148" cy="128" r="14"/></g>
    <g data-n="h0"><circle className="fill-hero-mark stroke-hero-mark" cx="24" cy="30" r="5.5"/></g>
    <g data-n="h1"><circle className="fill-hero-mark stroke-hero-mark" cx="70" cy="52" r="5.5"/></g>
    <g data-n="h2"><circle className="fill-hero-mark stroke-hero-mark" cx="104" cy="88" r="5.5"/></g>
    <g data-n="h3"><circle className="fill-hero-mark stroke-hero-mark" cx="148" cy="128" r="5.5"/></g>
    <g data-n="wall"><path strokeWidth="3" d="M236 8v164"/></g>
    <g data-n="no"><path {...soft} strokeDasharray="1 5" d="M264 36L304 60 278 102 310 142 264 158 278 102"/><circle className="fill-hero" {...soft} cx="264" cy="36" r="4.5"/><circle className="fill-hero" {...soft} cx="304" cy="60" r="4.5"/><circle className="fill-hero" {...soft} cx="278" cy="102" r="4.5"/><circle className="fill-hero" {...soft} cx="310" cy="142" r="4.5"/><circle className="fill-hero" {...soft} cx="264" cy="158" r="4.5"/></g>
  </>
);

export const moves: Move[] = [
  { n: "wall", k: [{ transform: "translateY(-190px)" }, { transform: "none" }], ms: 520, ease: "cubic-bezier(.3,1.25,.6,1)" },
  { n: "way", k: "draw", ms: 900, at: 420, ease: IN_OUT },
  { n: "h0", k: [{ transform: "scale(0)" }, { transform: "none" }], ms: 420, at: 360, ease: SETTLE, from: "box" },
  { n: "h1", k: [{ transform: "scale(0)" }, { transform: "none" }], ms: 420, at: 560, ease: SETTLE, from: "box" },
  { n: "h2", k: [{ transform: "scale(0)" }, { transform: "none" }], ms: 420, at: 800, ease: SETTLE, from: "box" },
  { n: "h3", k: [{ transform: "scale(0)" }, { transform: "none" }], ms: 420, at: 1240, ease: SETTLE, from: "box" },
  { n: "goal", k: [{ transform: "scale(0)" }, { transform: "none" }], ms: 700, at: 1300, ease: SETTLE, from: "box" },
  { n: "no", k: [{ opacity: 1 }, { opacity: 0.25, offset: 0.3 }, { opacity: 1 }], ms: 1300, at: 200, ease: "ease" },
];
