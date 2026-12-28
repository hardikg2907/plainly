import { box, line, mark, soft } from "../figure-frames";
import { type Move, SETTLE } from "../move";

// Lines of different weight from several tokens into one.
export const small = <><rect x="4" y="5" width="9" height="9" rx="2" /><rect x="4" y="20" width="9" height="9" rx="2" /><rect x="4" y="35" width="9" height="9" rx="2" /><rect x="33" y="18" width="12" height="12" rx="2" className={mark} /><path d="M13 39L33 27" /><path d="M13 24H33" strokeWidth="3.2" /><path d="M13 10L33 21" /></>;

// One word looks at the words before it. The thicker the line, the more it takes from that word.
export const large = (
  <>
    <rect className="fill-hero" x="30" y="10" width="76" height="30" rx="4" /><rect className="fill-hero" x="30" y="54" width="76" height="30" rx="4" /><rect className="fill-hero" x="30" y="98" width="76" height="30" rx="4" /><rect className="fill-hero" x="30" y="142" width="76" height="30" rx="4" />
    <path d="M44 25h48M44 69h40M44 113h48M44 157h30" {...soft} />
    <path data-n="w0" pathLength={1} d="M106 25C165 25 160 80 214 80" />
    <path data-n="w1" pathLength={1} strokeWidth="6" className={line} d="M106 69C160 69 160 88 214 88" />
    <path data-n="w2" pathLength={1} strokeWidth="2.6" className={line} d="M106 113C160 113 160 97 214 97" />
    <path data-n="w3" pathLength={1} d="M106 157C165 157 160 105 214 105" />
    <g data-n="sum"><rect x="214" y="66" width="92" height="52" rx="4" strokeWidth="2" className={box} /><path d="M230 84h60M230 100h38" strokeWidth="3" className={line} /></g>
  </>
);

export const moves: Move[] = [
  ...["w0", "w3", "w2", "w1"].map((n, i): Move => ({ n, k: "draw", ms: 520, at: i * 170 })),
  { n: "sum", k: [{ transform: "none" }, { transform: "scale(.94)", offset: 0.2 }, { transform: "none" }], ms: 700, at: 900, ease: SETTLE, from: "box" },
];
