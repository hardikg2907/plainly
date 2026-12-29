import { box, line, mark, soft } from "../figure-frames";
import { IN_OUT, SETTLE, type Move } from "../move";

// A reply is split into questions, each with its own mark.
export const small = (
  <>
    <rect x="4" y="7" width="24" height="34" rx="2" />
    <path d="M9 15h14M9 33h14" />
    <rect x="8" y="20" width="16" height="8" rx="1" className={mark} />
    <path d="M34 15l3 3 6-7M34 33l3 3 6-7M35 20l8 8M43 20l-8 8" />
  </>
);

// Each question leaves the reply as a row of its own, gets its mark, and takes a line to the grader that can see it.
const ROWS = [28, 60, 92, 124, 156];
/** The questions for code stand first, so that no two lines cross. */
const CODE = 2, FAILS = 1;
const toGrader = (y: number, i: number) => `M224 ${y}C244 ${y} 244 ${i < CODE ? 44 : 116} 264 ${i < CODE ? 44 : 116}`;

export const large = (
  <>
    <rect x="14" y="30" width="66" height="124" rx="4" />
    <path d="M24 48h46M24 66h36M24 84h46M24 102h30M24 120h46M24 138h38" strokeWidth="3" className={line} {...soft} />
    {ROWS.map((y, i) => (
      <g key={i} data-n={`row${i}`}>
        <rect x="102" y={y - 12} width="122" height="24" rx="3" className={i === FAILS ? box : undefined} />
        <path d={`M134 ${y}h${[70, 56, 76, 62, 68][i]}`} {...soft} />
      </g>
    ))}
    {ROWS.map((y, i) => (
      <path key={i} data-n={`mark${i}`} pathLength="1" strokeWidth="2.4" className={i === FAILS ? line : undefined} d={i === FAILS ? `M112 ${y - 5}l10 10M122 ${y - 5}l-10 10` : `M111 ${y}l4 4 8-9`} />
    ))}
    {ROWS.map((y, i) => <path key={i} data-n={`way${i}`} pathLength="1" d={toGrader(y, i)} {...soft} />)}
    <g data-n="code">
      <rect x="264" y="24" width="52" height="40" rx="4" className={mark} />
      <path d="M281 36l-8 8 8 8M299 36l8 8-8 8" />
    </g>
    <g data-n="model">
      <rect x="264" y="96" width="52" height="40" rx="4" />
      <rect x="280" y="106" width="20" height="20" rx="2" />
      <path d="M284 101v5M296 101v5M284 126v5M296 126v5M275 110h5M275 122h5M300 110h5M300 122h5" />
    </g>
    <path d="M290 140v6" strokeDasharray="3 4" />
    <circle cx="290" cy="155" r="6" />
    <path d="M278 176c0-16 24-16 24 0" />
  </>
);

export const moves: Move[] = [
  ...ROWS.map((_, i): Move => ({ n: `row${i}`, k: [{ transform: "translateX(-84px) scaleX(.4)", opacity: 0 }, { opacity: 1, offset: 0.25 }, { transform: "none", opacity: 1 }], ms: 420, at: i * 150, ease: IN_OUT, from: "box" })),
  ...ROWS.map((_, i): Move => ({ n: `mark${i}`, k: "draw", ms: 240, at: 800 + i * 150 })),
  ...ROWS.map((_, i): Move => ({ n: `way${i}`, k: "draw", ms: 380, at: 1650 + i * 90, ease: IN_OUT })),
  { n: "code", k: [{ transform: "scale(1)" }, { transform: "scale(1.15)", offset: 0.4 }, { transform: "scale(1)" }], ms: 420, at: 2100, ease: SETTLE, from: "box" },
  { n: "model", k: [{ transform: "scale(1)" }, { transform: "scale(1.15)", offset: 0.4 }, { transform: "scale(1)" }], ms: 420, at: 2300, ease: SETTLE, from: "box" },
];
