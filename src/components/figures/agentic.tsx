import { box, line, mark, soft } from "../figure-frames";
import { IN_OUT, type Move, OUT } from "../move";

// A word in the first page is the title of the second one, and the answer stands there.
export const small = <><rect x="5" y="6" width="18" height="26" rx="2" /><path d="M9.5 12.5h9M9.5 18h9" /><path d="M9.5 25h8" className="stroke-primary-ink" /><path d="M23 25h5" /><rect x="28" y="17" width="15" height="25" rx="2" className={mark} /><path d="M32 25h7M32 31h7M32 36h4" className="stroke-primary-ink" /></>;

export const large = (
  <>
    <rect className="fill-hero" x="8" y="10" width="96" height="124" rx="4" />
    <path {...soft} d="M22 28h44M22 46h68M22 62h56M22 106h68M22 120h36" />
    <rect strokeWidth="2" className={box} x="18" y="74" width="56" height="18" rx="3" /><path strokeWidth="3" className={line} d="M27 83h38" />
    <g data-n="page"><rect className="fill-hero" x="136" y="44" width="96" height="124" rx="4" /><path {...soft} d="M150 88h68M150 104h52M150 120h68" /><path strokeWidth="1.8" className={line} d="M137 59.5l6 5.5-6 5.5" /></g>
    <g data-n="way"><path pathLength={1} strokeWidth="1.8" className={line} d="M78 83C120 83 98 65 142 65" /></g>
    <g data-n="word"><rect strokeWidth="2" className={box} x="146" y="56" width="56" height="18" rx="3" /><path strokeWidth="3" className={line} d="M155 65h38" /></g>
    <g data-n="fact"><path strokeWidth="3" className={line} d="M150 144h40" /></g>
    <path d="M240 144h16M250 138l6 6-6 6" {...soft} />
    <g data-n="answer"><rect className="fill-hero" x="264" y="124" width="58" height="40" rx="4" /><path strokeWidth="3" className={line} d="M274 144h38" /></g>
  </>
);

export const moves: Move[] = [
  { n: "word", k: [{ transform: "translate(-128px, 18px)" }, { transform: "none" }], ms: 760, ease: IN_OUT },
  { n: "way", k: "draw", ms: 760, ease: IN_OUT },
  { n: "page", k: [{ transform: "translateY(16px)", opacity: 0 }, { transform: "none", opacity: 1 }], ms: 420, at: 560, ease: OUT },
  { n: "fact", k: [{ transform: "scaleX(0)" }, { transform: "none" }], ms: 300, at: 1020, ease: "linear", from: "0 50%" },
  { n: "answer", k: [{ transform: "translateX(-40px)", opacity: 0 }, { transform: "none", opacity: 1 }], ms: 460, at: 1340, ease: OUT },
];
