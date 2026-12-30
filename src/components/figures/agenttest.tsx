import { box, line, mark, soft } from "../figure-frames";
import { IN_OUT, type Move, OUT } from "../move";

// Tasks are rows and runs are columns. Only a row without a cross counts, and it is the marked one.
const GAP = 34, LEFT = 78, TOP = 14;
const ROWS = ["11011", "11111", "10110", "11111", "11101"];
const tick = (x: number, y: number) => `M${x + 6} ${y + 13}l4.5 4.5L${x + 19} ${y + 7}`, cross = (x: number, y: number) => `M${x + 7} ${y + 7}l10 10M${x + 17} ${y + 7}l-10 10`;

export const small = <><rect x="4" y="18" width="40" height="12" rx="3" className={mark} /><path d="M8 8.5l2.5 2.5L15 6M21 8.5l2.5 2.5L28 6M34 6l6 6M40 6l-6 6" /><path d="M8 24.5l2.5 2.5 4.5-5M21 24.5l2.5 2.5 4.5-5M34 24.5l2.5 2.5 4.5-5" className="stroke-primary-ink" /><path d="M8 37l6 6M14 37l-6 6M21 40.5l2.5 2.5 4.5-5M34 40.5l2.5 2.5 4.5-5" /></>;

export const large = (
  <>
    {ROWS.map((row, r) => <path key={r} d={`M22 ${TOP + r * GAP + 12}h36`} {...(row.includes("0") ? soft : { strokeWidth: 2.4, className: line })} />)}
    <g data-n="full">{ROWS.map((row, r) => (row.includes("0") ? null : <rect key={r} x={LEFT - 7} y={TOP + r * GAP - 5} width={5 * GAP + 4} height="34" rx="6" strokeWidth="2" className={box} />))}</g>
    {[0, 1, 2, 3, 4].map((c) => (
      <g key={c} data-n={`run${c}`}>
        {ROWS.map((row, r) => { const x = LEFT + c * GAP, y = TOP + r * GAP, full = !row.includes("0"); return <g key={r}><rect x={x} y={y} width="24" height="24" rx="4" className={full ? line : undefined} /><path d={row[c] === "1" ? tick(x, y) : cross(x, y)} strokeWidth="2" className={full ? line : undefined} /></g>; })}
      </g>
    ))}
    <g data-n="count"><path d={`M258 ${TOP + GAP + 12}h14v${2 * GAP}h-14M272 ${TOP + 2 * GAP + 12}h12`} strokeWidth="1.8" className={line} /><path d="M295 87a9.5 9.5 0 1 1 17 6L294.5 109h19" strokeWidth="3" className={line} /></g>
  </>
);

// The five runs of all tasks arrive one after the other. Then the rows that are right each time get their frame, and are counted: 2.
export const moves: Move[] = [
  ...[0, 1, 2, 3, 4].map((c): Move => ({ n: `run${c}`, k: [{ transform: "translateY(-12px)", opacity: 0 }, { transform: "none", opacity: 1 }], ms: 260, at: c * 230, ease: OUT })),
  { n: "full", k: [{ transform: "scaleX(0)", opacity: 0.4 }, { transform: "none", opacity: 1 }], ms: 520, at: 1300, ease: IN_OUT, from: "0 50%" },
  { n: "count", k: [{ transform: "translateX(-16px)", opacity: 0 }, { transform: "none", opacity: 1 }], ms: 320, at: 1760, ease: OUT },
];
