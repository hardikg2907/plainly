import { box, line, mark, soft } from "../figure-frames";
import { IN_OUT, type Move, SETTLE } from "../move";

// Written steps, one of them struck out and written again, and then the answer.
export const small = <><path d="M8 9h26M8 18h26M8 27h26" /><path d="M5 20.5l32 -5" /><rect x="8" y="34" width="20" height="9" rx="2" className={mark} /></>;

/** One written step: the sign of thinking, and a line of text. */
const step = (y: number, width: number) => <><path d={`M34 ${y - 6}v12h12z`} className="fill-hero-mark" stroke="none" /><path d={`M58 ${y}h${width}`} strokeWidth="5" /></>;

export const large = (
  <>
    <rect {...soft} x="18" y="12" width="200" height="160" rx="6" />
    <g data-n="s0">{step(38, 134)}</g>
    <g data-n="old" opacity="0.5">{step(72, 108)}</g>
    <path data-n="strike" pathLength={1} strokeWidth="2.2" className={line} d="M28 78L180 66" />
    <g data-n="new"><rect className={box} x="26" y="93" width="180" height="26" rx="4" />{step(106, 122)}</g>
    <g data-n="s3">{step(142, 92)}</g>
    <path data-n="way" pathLength={1} d="M222 92h24M238 85l8 7-8 7" />
    <g data-n="answer"><rect x="254" y="70" width="58" height="44" rx="5" strokeWidth="2" /><rect x="268" y="85" width="14" height="14" rx="2" className="fill-hero-mark" stroke="none" /><path d="M289 92h10" strokeWidth="4" /></g>
  </>
);

const write = (n: string, at: number): Move => ({ n, k: [{ transform: "scaleX(0)" }, { transform: "none" }], ms: 340, at, ease: "linear", from: "0 50%" });

// A line of length 0 still shows its round end as a dot, so it stays hidden until it starts.
const draw = (n: string, at: number, ms: number): Move => ({ n, k: [{ strokeDasharray: "0 1", opacity: 0 }, { opacity: 1, offset: 0.06 }, { strokeDasharray: "1 0", opacity: 1 }], ms, at, ease: IN_OUT });

export const moves: Move[] = [
  write("s0", 0),
  write("old", 340),
  draw("strike", 860, 260),
  { n: "old", k: [{ opacity: 1 }, { opacity: 0.5 }], ms: 260, at: 1000 },
  write("new", 1220),
  write("s3", 1560),
  draw("way", 1960, 220),
  { n: "answer", k: [{ transform: "scale(0)", opacity: 0 }, { transform: "none", opacity: 1 }], ms: 520, at: 2140, ease: SETTLE, from: "box" },
];
