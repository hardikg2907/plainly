import { box, line, mark, soft } from "../figure-frames";
import { IN_OUT, type Move, OUT } from "../move";

// A slip from the model asks for something, a drawer on your side opens, and one card from it goes back.
export const small = <><rect x="5" y="8" width="17" height="32" rx="3" /><path d="M5 18.7h17M5 29.3h17M11 13.4h5M11 34.6h5" /><rect x="15" y="20" width="14" height="8" rx="1.5" className={mark} /><path d="M35 24h8M40 21l3 3-3 3" /></>;

export const large = (
  <>
    <rect x="18" y="22" width="84" height="140" rx="4" />
    <path d="M18 68.7h84M18 115.3h84" />
    <path d="M50 45.5h20M50 138.5h20" strokeWidth="3" {...soft} />
    <g data-n="drawer"><rect x="44" y="74" width="84" height="36" rx="3" className={box} /><path d="M116 86v12" strokeWidth="3" className={line} /></g>
    <rect x="244" y="22" width="68" height="140" rx="4" />
    <path d="M260 44h36M260 56h36M260 68h24" {...soft} />
    <g data-n="ask"><rect x="160" y="34" width="58" height="26" rx="3" /><path d="M170 47h26M206 42v10" {...soft} /></g>
    <path d="M236 47h-10M150 47h-26M130 41l-6 6 6 6" {...soft} />
    <g data-n="card"><rect x="168" y="116" width="50" height="30" rx="3" className={box} /><path d="M177 126h32M177 135h20" strokeWidth="3" className={line} /></g>
    <path d="M136 131h24M222 131h14M230 125l6 6-6 6" />
  </>
);

export const moves: Move[] = [
  { n: "ask", k: [{ transform: "translateX(46px)", opacity: 0 }, { opacity: 1, offset: 0.2 }, { transform: "none", opacity: 1 }], ms: 620, ease: IN_OUT },
  { n: "drawer", k: [{ transform: "translateX(-26px)" }, { transform: "none" }], ms: 480, at: 620, ease: OUT },
  { n: "card", k: [{ transform: "translate(-58px, -40px)", opacity: 0 }, { opacity: 1, offset: 0.25 }, { transform: "none", opacity: 1 }], ms: 760, at: 1050, ease: IN_OUT },
];
