import { box, line, mark, soft } from "../figure-frames";
import { IN_OUT, SETTLE, type Move } from "../move";

export const small = <><path d="M7 12h12c8 0 6 12 14 12h8M7 36h12c8 0 6-12 14-12" /><circle cx="36" cy="24" r="3" className={mark} /></>;

// Two result lists. The page that stands in both comes first in the joined list.
export const large = (
  <>
    <rect className="fill-hero" x="8" y="8" width="108" height="76" rx="4"/><rect className="fill-hero" x="8" y="96" width="108" height="76" rx="4"/><path {...soft} d="M22 24h72"/><path {...soft} d="M22 64h72"/><path {...soft} d="M22 112h64"/><path {...soft} d="M22 152h64"/>
    <g data-n="a"><rect strokeWidth="2" className={box} x="16" y="36" width="92" height="20" rx="3"/><path strokeWidth="3" className={line} d="M24 46h60"/></g>
    <g data-n="z"><rect strokeWidth="2" className={box} x="16" y="124" width="92" height="20" rx="3"/><path strokeWidth="3" className={line} d="M24 134h60"/></g>
    <rect className="fill-hero" x="204" y="20" width="118" height="140" rx="4"/>
    <g data-n="s0"><rect strokeWidth="2" className={box} x="212" y="30" width="102" height="30" rx="3"/><path strokeWidth="3" className={line} d="M224 45h72"/></g>
    <g data-n="s1"><path {...soft} d="M224 80h66"/></g>
    <g data-n="s2"><path {...soft} d="M224 106h78"/></g>
    <g data-n="s3"><path {...soft} d="M224 132h52"/></g>
  </>
);

export const moves: Move[] = [
  { n: "a", k: [{ transform: "none" }, { transform: "translate(196px,60px)", offset: 0.55 }, { transform: "translate(196px,60px)", opacity: 0, offset: 0.56 }, { transform: "none", opacity: 0, offset: 0.8 }, { transform: "none", opacity: 1 }], ms: 1700, ease: IN_OUT },
  { n: "z", k: [{ transform: "none" }, { transform: "translate(196px,-28px)", offset: 0.55 }, { transform: "translate(196px,-28px)", opacity: 0, offset: 0.56 }, { transform: "none", opacity: 0, offset: 0.8 }, { transform: "none", opacity: 1 }], ms: 1700, ease: IN_OUT },
  { n: "s0", k: [{ transform: "translateY(61px)", opacity: 0 }, { transform: "translateY(61px)", opacity: 1, offset: 0.2 }, { transform: "none", opacity: 1 }], ms: 700, at: 880, ease: SETTLE },
  { n: "s1", k: [{ transform: "translateY(-26px)" }, { transform: "none" }], ms: 420, at: 1130 },
  { n: "s2", k: [{ transform: "translateY(-26px)" }, { transform: "none" }], ms: 420, at: 1070 },
  { n: "s3", k: [{ transform: "translateY(0px)" }, { transform: "none" }], ms: 420, at: 1010 },
];
