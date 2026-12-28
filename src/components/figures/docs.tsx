import { line, mark, soft } from "../figure-frames";
import { IN_OUT, type Move } from "../move";

export const small = <><rect x="6" y="6" width="22" height="30" rx="2" /><path d="M10 13h5M10 19h5M10 25h5M20 13h4M20 19h4M20 25h4" /><path d="M24 40h8" /><rect x="29" y="27" width="14" height="15" rx="2" className={mark} /><path d="M33 33h6M33 37h4" className="stroke-primary-ink" /></>;

// A page with two columns and a table. The text comes out in reading order, each row with its names.
export const large = (
  <>
    <rect className="fill-hero" x="8" y="8" width="120" height="164" rx="4"/>
    <g data-n="l0"><path {...soft} d="M22 30h38"/></g>
    <g data-n="l1"><path {...soft} d="M22 47h32"/></g>
    <g data-n="l2"><path {...soft} d="M22 64h38"/></g>
    <g data-n="l3"><path {...soft} d="M22 81h26"/></g>
    <g data-n="r0"><path strokeWidth="3" className={line} d="M76 30h38"/></g>
    <g data-n="r1"><path strokeWidth="3" className={line} d="M76 47h30"/></g>
    <g data-n="r2"><path strokeWidth="3" className={line} d="M76 64h38"/></g>
    <g data-n="r3"><path strokeWidth="3" className={line} d="M76 81h32"/></g>
    <path d="M22 112h92M22 130h92M22 148h92M22 112v36M54 112v36M84 112v36M114 112v36"/>
    <g data-n="beam" opacity="0"><path strokeWidth="3" className={line} d="M2 8h132"/></g>
    <rect className="fill-hero" x="196" y="8" width="126" height="164" rx="4"/>
    <g data-n="L0"><path {...soft} d="M210 28h98"/></g>
    <g data-n="L1"><path {...soft} d="M210 45h84"/></g>
    <g data-n="L2"><path {...soft} d="M210 62h98"/></g>
    <g data-n="L3"><path {...soft} d="M210 79h68"/></g>
    <g data-n="R0"><path strokeWidth="3" className={line} d="M210 96h98"/></g>
    <g data-n="R1"><path strokeWidth="3" className={line} d="M210 113h78"/></g>
    <g data-n="R2"><path strokeWidth="3" className={line} d="M210 130h98"/></g>
    <g data-n="R3"><path strokeWidth="3" className={line} d="M210 147h84"/></g>
  </>
);

export const moves: Move[] = [
  { n: "beam", k: [{ transform: "none", opacity: 1 }, { transform: "translateY(164px)", opacity: 1 }], ms: 1200, ease: "linear" },
  { n: "L0", k: [{ transform: "translate(-188px,2px) scaleX(.39)", opacity: 0 }, { transform: "translate(-188px,2px) scaleX(.39)", opacity: 1, offset: 0.1 }, { transform: "none", opacity: 1 }], ms: 620, at: 170, ease: IN_OUT, from: "0 50%" },
  { n: "R0", k: [{ transform: "translate(-134px,-66px) scaleX(.39)", opacity: 0 }, { transform: "translate(-134px,-66px) scaleX(.39)", opacity: 1, offset: 0.1 }, { transform: "none", opacity: 1 }], ms: 620, at: 620, ease: IN_OUT, from: "0 50%" },
  { n: "L1", k: [{ transform: "translate(-188px,2px) scaleX(.39)", opacity: 0 }, { transform: "translate(-188px,2px) scaleX(.39)", opacity: 1, offset: 0.1 }, { transform: "none", opacity: 1 }], ms: 620, at: 260, ease: IN_OUT, from: "0 50%" },
  { n: "R1", k: [{ transform: "translate(-134px,-66px) scaleX(.39)", opacity: 0 }, { transform: "translate(-134px,-66px) scaleX(.39)", opacity: 1, offset: 0.1 }, { transform: "none", opacity: 1 }], ms: 620, at: 710, ease: IN_OUT, from: "0 50%" },
  { n: "L2", k: [{ transform: "translate(-188px,2px) scaleX(.39)", opacity: 0 }, { transform: "translate(-188px,2px) scaleX(.39)", opacity: 1, offset: 0.1 }, { transform: "none", opacity: 1 }], ms: 620, at: 350, ease: IN_OUT, from: "0 50%" },
  { n: "R2", k: [{ transform: "translate(-134px,-66px) scaleX(.39)", opacity: 0 }, { transform: "translate(-134px,-66px) scaleX(.39)", opacity: 1, offset: 0.1 }, { transform: "none", opacity: 1 }], ms: 620, at: 800, ease: IN_OUT, from: "0 50%" },
  { n: "L3", k: [{ transform: "translate(-188px,2px) scaleX(.39)", opacity: 0 }, { transform: "translate(-188px,2px) scaleX(.39)", opacity: 1, offset: 0.1 }, { transform: "none", opacity: 1 }], ms: 620, at: 440, ease: IN_OUT, from: "0 50%" },
  { n: "R3", k: [{ transform: "translate(-134px,-66px) scaleX(.39)", opacity: 0 }, { transform: "translate(-134px,-66px) scaleX(.39)", opacity: 1, offset: 0.1 }, { transform: "none", opacity: 1 }], ms: 620, at: 890, ease: IN_OUT, from: "0 50%" },
];
