import { box, dots, line, mark, soft } from "../figure-frames";
import { OUT, SETTLE, type Move } from "../move";

// A page, and the fields of a row. The marked field did not take its value.
export const small = <><rect x="5" y="7" width="18" height="34" rx="2" /><path d="M9 14h10M9 20h7M9 26h10M9 33h6" /><rect x="30" y="7" width="13" height="8" rx="1.5" /><rect x="30" y="20" width="13" height="8" rx="1.5" className={mark} strokeDasharray="3 3" /><rect x="30" y="33" width="13" height="8" rx="1.5" /></>;

/** Where each value stands on the page, and the cell of the row that it goes to. */
const VALUES = [{ y: 48, x: 150 }, { y: 70, x: 192 }, { y: 100, x: 234 }, { y: 136, x: 276 }];
const HELD = 2, ROW = 66, BELOW = 126, CELL = 36;

export const large = (
  <>
    <rect x="18" y="12" width="104" height="160" rx="4" />
    <path {...soft} d="M32 28h44" />
    {VALUES.map((v) => <path key={v.y} {...soft} d={`M32 ${v.y}h26M32 ${v.y + 9}h60`} />)}
    {VALUES.map((v, i) => <rect key={v.x} x={v.x} y={ROW} width={CELL} height="28" rx="3" {...(i === HELD ? dots : { className: box })} />)}
    {VALUES.map((v, i) => <path key={v.x} data-n={`v${i}`} strokeWidth="5" className={line} d={`M${v.x + 8} ${i === HELD ? BELOW : ROW + 14}h${CELL - 16}`} />)}
    <g data-n="held">
      <rect x={VALUES[HELD]!.x} y={BELOW - 14} width={CELL} height="28" rx="3" />
      <path strokeWidth="2.2" className={line} d={`M${VALUES[HELD]!.x + 12} ${BELOW + 22}l12 12M${VALUES[HELD]!.x + 24} ${BELOW + 22}l-12 12`} />
    </g>
  </>
);

const from = (i: number) => `translate(${32 + 5 - (VALUES[i]!.x + 8)}px, ${VALUES[i]!.y - (i === HELD ? BELOW : ROW + 14)}px)`;

export const moves: Move[] = [
  ...VALUES.flatMap((_, i): Move[] => (i === HELD ? [] : [{ n: `v${i}`, k: [{ transform: from(i) }, { transform: "none" }], ms: 620, at: i * 170, ease: SETTLE }])),
  // It goes as far as the others, meets its cell, and drops back.
  { n: `v${HELD}`, k: [{ transform: from(HELD) }, { transform: `translate(0px, ${ROW + 28 - BELOW}px)`, offset: 0.55 }, { transform: "none" }], ms: 900, at: HELD * 170, ease: OUT },
  { n: "held", k: [{ opacity: 0 }, { opacity: 0, offset: 0.75 }, { opacity: 1 }], ms: 1300, at: HELD * 170 },
];
