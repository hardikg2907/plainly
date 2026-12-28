import { box, line, soft } from "../figure-frames";
import { IN_OUT, SETTLE, type Move } from "../move";

// A fixed text with one gap, which many messages go through.
export const small = <><rect x="6" y="6" width="24" height="36" rx="3" /><path d="M11 14h14M11 20h10" /><rect x="11" y="28" width="14" height="8" rx="1.5" strokeDasharray="3 3" /><path d="M35 14h7M35 24h7M35 34h7" /></>;

// Messages go into the gap of one template, and each gets its box in the wall on the right.
export const large = (
  <>
    <rect x="12" y="36" width="50" height="28" rx="6" />
    <rect x="12" y="78" width="50" height="28" rx="6" />
    <rect x="12" y="120" width="50" height="28" rx="6" />
    <path d="M22 50h30M22 92h22M22 134h26" {...soft} />
    <path d="M68 92h32M94 86l8 6-8 6" />
    <rect x="108" y="20" width="88" height="144" rx="4" />
    <path d="M120 40h64M120 52h52M120 64h60M120 82h64M120 106h56" strokeWidth="3" className={line} />
    <path data-n="rule" pathLength={1} d="M120 94h44" strokeWidth="3" className={line} />
    <rect x="118" y="124" width="68" height="26" rx="3" strokeDasharray="5 4" />
    <rect x="126" y="132" width="52" height="10" rx="2" className={box} />
    <path d="M202 92h18M214 86l8 6-8 6" />
    {Array.from({ length: 48 }, (_, i) => {
      const at = { x: 232 + (i % 6) * 15, y: 34 + Math.floor(i / 6) * 15, width: 11, height: 11, rx: 2 }, score = (i * 7) % 5;
      // Some marks have an empty square under them, which shows while the new line is not written yet.
      return score === 2 ? <g key={i}><rect data-n={`old${i % 6}`} {...at} opacity="0" /><rect data-n={`new${i % 6}`} {...at} className={box} /></g> : <rect key={i} {...at} className={score < 2 ? box : undefined} />;
    })}
  </>
);

export const moves: Move[] = [
  { n: "rule", k: "draw", ms: 560, ease: IN_OUT },
  ...[0, 1, 2, 3, 4, 5].flatMap((col): Move[] => {
    const at = 700 + col * 160;
    return [
      { n: `old${col}`, k: [{ opacity: 1 }, { opacity: 1, offset: at / (at + 420) }, { opacity: 0 }], ms: at + 420, ease: "linear" },
      { n: `new${col}`, k: [{ transform: "scale(0)", opacity: 0 }, { transform: "none", opacity: 1 }], ms: 420, at, ease: SETTLE, from: "box" },
    ];
  }),
];
