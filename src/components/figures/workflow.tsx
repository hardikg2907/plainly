import { box, line, mark, soft } from "../figure-frames";
import { IN_OUT, type Move, OUT } from "../move";

// Two ways, one with fixed steps and one without, and the same gate stands before the end of both.
export const small = <><path d="M5 24h6M11 24c5 0 3-11 9-11h10M11 24c5 0 3 11 9 11 4 0 3-6 6-6s2 6 4 6" /><rect x="30" y="7" width="5.5" height="34" rx="2" className={mark} /><path d="M35.5 24h7M40 20.5l3.5 3.5-3.5 3.5" /></>;

export const large = (
  <>
    <circle cx="26" cy="92" r="9" />
    <path d="M35 92h15M50 92c22 0 12-44 40-44h4M50 92c22 0 12 44 40 44" />
    <g><rect x="94" y="34" width="28" height="28" rx="4" /><rect x="138" y="34" width="28" height="28" rx="4" /><rect x="182" y="34" width="28" height="28" rx="4" /><path d="M122 48h16M166 48h16M210 48h24" /><path d="M101 48h14M145 48h14M189 48h14" {...soft} /></g>
    <path d="M90 136c18 0 10-22 28-22s6 42 26 42 8-44 28-44 10 24 24 24h38" />
    <g data-n="gate"><rect x="234" y="20" width="16" height="144" rx="4" strokeWidth="2" className={box} /><path d="M242 34v116" strokeWidth="3" className={line} /></g>
    <path d="M250 92h22M265 85l7 7-7 7" />
    <rect x="280" y="66" width="42" height="52" rx="4" /><path d="M289 82h24M289 92h24M289 102h14" {...soft} />
    <g data-n="top"><circle cx="222" cy="48" r="6" className={box} /></g>
    <g data-n="low"><circle cx="222" cy="136" r="6" className={box} /></g>
  </>
);

export const moves: Move[] = [
  { n: "top", k: [{ transform: "translate(-196px, 44px)", opacity: 0 }, { transform: "translate(-172px, 44px)", opacity: 1, offset: 0.15 }, { transform: "translate(-114px, 0)", offset: 0.4 }, { transform: "none" }], ms: 1100, ease: IN_OUT },
  { n: "low", k: [{ transform: "translate(-196px, -44px)", opacity: 0 }, { transform: "translate(-172px, -44px)", opacity: 1, offset: 0.1 }, { transform: "translate(-132px, 0)", offset: 0.28 }, { transform: "translate(-104px, -22px)", offset: 0.42 }, { transform: "translate(-78px, 20px)", offset: 0.6 }, { transform: "translate(-50px, -24px)", offset: 0.78 }, { transform: "none" }], ms: 1700, at: 200, ease: "linear" },
  { n: "gate", k: [{ transform: "translateY(-30px)", opacity: 0 }, { transform: "none", opacity: 1 }], ms: 420, at: 900, ease: OUT },
];
