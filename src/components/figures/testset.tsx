import { box, line, mark, soft } from "../figure-frames";
import { IN_OUT, SETTLE, type Move } from "../move";

// A reply with one marked sentence becomes a test with a check.
export const small = <><rect x="5" y="8" width="22" height="32" rx="2" /><path d="M10 16h12M10 32h12" /><rect x="9" y="21" width="14" height="6" rx="1" className={mark} /><path d="M31 25l4 5 8-11" /></>;

// Notes leave the marked sentence of a reply and fall into piles. The highest pile becomes a test case.
const PILES = [{ x: 124, n: 1 }, { x: 160, n: 4 }, { x: 196, n: 2 }];
const SLIPS = PILES.flatMap(({ x, n }) => Array.from({ length: n }, (_, i) => ({ x, y: 137 - i * 17, top: n === 4 })));
const FROM = { x: 58, y: 78 };

export const large = (
  <>
    <rect x="16" y="30" width="84" height="124" rx="4" />
    <path d="M28 46h60M28 60h46M28 100h60M28 116h52M28 132h38" strokeWidth="3" className={line} {...soft} />
    <rect data-n="found" x="24" y="70" width="68" height="16" rx="3" className={box} />
    <path d="M30 78h52" strokeWidth="3" className={line} />
    <path d="M118 156h114" />
    {SLIPS.map((s, i) => (
      <g key={i} data-n={`slip${i}`}>
        <rect x={s.x} y={s.y} width="30" height="13" rx="2" className={s.top ? box : undefined} />
        <path d={`M${s.x + 6} ${s.y + 6.5}h18`} {...soft} />
      </g>
    ))}
    <path data-n="way" pathLength="1" d="M176 78C180 24 266 14 280 46M272 41l8 7 4-10" />
    <g data-n="card">
      <rect x="248" y="56" width="66" height="100" rx="4" className={mark} />
      <path d="M260 74h42M260 88h28" strokeWidth="3" className={line} {...soft} />
    </g>
    <path data-n="pass" pathLength="1" d="M264 124l12 13 24-28" strokeWidth="3" className={line} />
  </>
);

/** The place in the order of fall, so that the piles grow side by side. */
const ORDER = [1, 0, 2, 5, 6, 3, 4];
export const moves: Move[] = [
  { n: "found", k: [{ transform: "scaleX(0)" }, { transform: "none" }], ms: 300, from: "0 50%" },
  ...SLIPS.map((s, i): Move => ({
    n: `slip${i}`,
    k: [
      { transform: `translate(${FROM.x - s.x - 15}px, ${FROM.y - s.y - 6.5}px)`, opacity: 0 },
      { opacity: 1, offset: 0.2 },
      { transform: "none", opacity: 1 },
    ],
    ms: 520, at: 300 + ORDER[i]! * 190, ease: IN_OUT,
  })),
  { n: "way", k: "draw", ms: 400, at: 2050 },
  { n: "card", k: [{ transform: "scale(0)" }, { transform: "none" }], ms: 350, at: 2350, ease: SETTLE, from: "box" },
  { n: "pass", k: "draw", ms: 350, at: 2700 },
];
