import { box, line, mark, soft } from "../figure-frames";
import { IN_OUT, type Move } from "../move";

// A guess, its loss, and the way back to the model.
export const small = <><rect x="4" y="16" width="14" height="14" rx="2" /><rect x="30" y="16" width="14" height="14" rx="2" className={mark} /><path d="M18 23h12M37 30v8H11v-8" /></>;

// The model guesses, the text says what was right, and the difference goes back into the model.
export const large = (
  <>
    <rect className="fill-hero" x="24" y="30" width="104" height="66" rx="4" />
    {[0, 1, 2, 3, 4].map((i) => <g key={i}><path d={`M40 ${42 + i * 10.5}h72`} {...soft} /><circle data-n={`dial${i}`} className="fill-hero" cx={[62, 92, 74, 100, 54][i]} cy={42 + i * 10.5} r="3.6" /></g>)}
    <path data-n="guess" pathLength={1} d="M134 63h62M189 57l7 6-7 6" />
    <rect className="fill-hero" x="204" y="30" width="102" height="66" rx="4" />
    <path d="M222 82V62M290 82V72" strokeWidth="9" {...soft} />
    <path data-n="right" d="M256 82V46" strokeWidth="9" className={line} />
    <path data-n="back" pathLength={1} strokeWidth="2" className={line} d="M255 102v44H76v-42M69 111l7-7 7 7" />
    <rect className="fill-hero" x="130" y="130" width="72" height="32" rx="4" /><rect x="130" y="130" width="72" height="32" rx="4" strokeWidth="2" className={box} /><path d="M146 146h40" strokeWidth="3" className={line} />
  </>
);

export const moves: Move[] = [
  { n: "guess", k: "draw", ms: 420, ease: IN_OUT },
  { n: "right", k: [{ transform: "scaleY(.45)" }, { transform: "scaleY(.45)", offset: 0.8 }, { transform: "none" }], ms: 1700, from: "50% 100%" },
  { n: "back", k: "draw", ms: 620, at: 520, ease: IN_OUT },
  ...[14, -16, 12, -20, 18].map((x, i): Move => ({ n: `dial${i}`, k: [{ transform: `translateX(${x}px)` }, { transform: "none" }], ms: 420, at: 1080 + i * 50 })),
];
