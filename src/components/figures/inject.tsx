import { box, line, mark } from "../figure-frames";
import { IN_OUT, type Move, OUT } from "../move";

// Harm needs three circles that overlap: a text from outside, a way out and private data. One of them moves away, and the middle is empty.
export const small = <><circle cx="33.5" cy="17" r="9.5" /><circle cx="28" cy="29.5" r="9.5" /><circle cx="11" cy="17" r="8" className={mark} strokeDasharray="3 3.3" /><path d="M37 36h7M41 33l3 3-3 3" /></>;

export const large = (
  <>
    <circle cx="238" cy="66" r="48" />
    <circle cx="208" cy="122" r="48" />
    <path d="M248 54h28v20h-28zM248 56l14 10 14-10" />
    <path d="M196 146h22M211 139l7 7-7 7" />
    <path data-n="harm" d="M224.8 77A48 48 0 0 0 191.2 77A48 48 0 0 0 208 103.5A48 48 0 0 0 224.8 77Z" strokeWidth="2.5" className="fill-hero-mark stroke-hero-mark" opacity="0" />
    <g data-n="data"><circle cx="68" cy="66" r="48" className={box} strokeDasharray="6 6" /><path d="M54 54v24c0 7 28 7 28 0V54" strokeWidth="2" className={line} /><ellipse cx="68" cy="54" rx="14" ry="5" strokeWidth="2" className={line} /></g>
  </>
);

export const moves: Move[] = [
  { n: "data", k: [{ transform: "translateX(110px)" }, { transform: "translateX(110px)", offset: 0.3 }, { transform: "none" }], ms: 1500, ease: IN_OUT },
  { n: "harm", k: [{ opacity: 1 }, { opacity: 1, offset: 0.55 }, { opacity: 0 }], ms: 850, ease: OUT },
];
