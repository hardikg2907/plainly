import { box, line, mark, soft } from "../figure-frames";
import { IN_OUT, SETTLE, type Move } from "../move";

// Users fall through a coin into two groups, and the gap between the groups has a range.
export const small = (
  <>
    <circle cx="24" cy="10" r="6" />
    <path d="M24 4v12M19 14l-7 6M29 14l7 6" />
    <rect x="5" y="22" width="16" height="12" rx="2" />
    <rect x="27" y="22" width="16" height="12" rx="2" className={mark} />
    <path d="M6 42h36M24 37v10M19 39v6M39 39v6M19 42h20" />
  </>
);

const COIN = [165, 58] as const;
/** Each user starts in the row at the top and ends in a group. The places take turns, as chance would. */
const USERS = [[61, 115], [225, 115], [85, 115], [249, 115], [273, 115], [109, 115]] as const;
const start = (i: number) => 105 + i * 24;

export const large = (
  <>
    <circle cx={COIN[0]} cy={COIN[1]} r="17" data-n="coin" />
    <path data-n="coin" d={`M${COIN[0]} ${COIN[1] - 11}a11 11 0 0 1 0 22z`} className={box} />
    <path d="M148 66C110 72 86 80 86 94M182 66c38 6 62 14 62 28" {...soft} />
    <rect x="42" y="96" width="88" height="38" rx="4" />
    <rect x="206" y="96" width="88" height="38" rx="4" className={box} />
    <path d="M212 134l20-38M234 134l20-38M256 134l20-38M278 134l14-27" strokeWidth="1" {...soft} />
    {USERS.map(([x, y], i) => <circle key={i} data-n={`user${i}`} cx={x} cy={y} r="7" className="fill-hero-line" />)}
    <path data-n="axis" pathLength="1" d="M62 165h206" {...soft} />
    <path d="M165 152v26" strokeDasharray="3 4" />
    <path data-n="range" pathLength="1" strokeWidth="6" className={line} d="M176 165h68" />
    <path data-n="ends" pathLength="1" strokeWidth="2.4" d="M176 155v20M244 155v20" />
    <circle data-n="gap" cx="210" cy="165" r="6" className="fill-hero-line" />
  </>
);

export const moves: Move[] = [
  ...USERS.map(([x, y], i): Move => ({ n: `user${i}`, k: [{ transform: `translate(${start(i) - x}px, ${18 - y}px)` }, { transform: `translate(${COIN[0] - x}px, ${COIN[1] - y}px)`, offset: 0.45 }, { transform: "none" }], ms: 640, at: i * 190, ease: IN_OUT })),
  { n: "coin", k: [{ transform: "scaleX(1)" }, { transform: "scaleX(.15)", offset: 0.5 }, { transform: "scaleX(1)" }], ms: 190, at: 260, times: 6, from: `${COIN[0]}px ${COIN[1]}px` },
  { n: "axis", k: "draw", ms: 300, at: 1650 },
  { n: "range", k: "draw", ms: 420, at: 1950, ease: IN_OUT },
  { n: "ends", k: "draw", ms: 240, at: 2350 },
  { n: "gap", k: [{ transform: "scale(0)" }, { transform: "scale(1)" }], ms: 380, at: 2450, ease: SETTLE, from: "box" },
];
