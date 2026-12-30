import { box, line, mark, soft } from "../figure-frames";
import { type Move, OUT } from "../move";

// Something goes around a loop, and a bar across it ends the run.
export const small = <><path d="M31 21a13 13 0 1 0-1.8 9.6" /><path d="M4.8 21.5l3.2-3.7 3.4 3.5" /><rect x="22" y="21.5" width="17" height="5.5" rx="2" className={mark} /><path d="M35 34h8M40 31l3 3-3 3" /></>;

export const large = (
  <>
    <circle cx="122" cy="92" r="64" />
    <circle cx="122" cy="92" r="46" {...soft} />
    <path d="M50 97l8-10 8 10" />
    <g data-n="dot"><circle cx="177.4" cy="60" r="9" className={box} /></g>
    <g data-n="bar"><rect x="156" y="86" width="60" height="12" rx="3" className={box} /><path d="M166 92h40" strokeWidth="3" className={line} /></g>
    <g data-n="out"><path d="M224 92h22M239 85l7 7-7 7" /><rect x="256" y="64" width="58" height="56" rx="4" /><path d="M267 82h36M267 92h36M267 102h22" {...soft} /></g>
  </>
);

export const moves: Move[] = [
  { n: "dot", k: [{ transform: "rotate(-750deg)" }, { transform: "none" }], ms: 1900, ease: "cubic-bezier(.3,0,.5,1)", from: "122px 92px" },
  { n: "bar", k: [{ transform: "translateX(34px)", opacity: 0 }, { transform: "none", opacity: 1 }], ms: 300, at: 1550, ease: OUT },
  { n: "out", k: [{ opacity: 0 }, { opacity: 1 }], ms: 400, at: 1950, ease: OUT },
];
