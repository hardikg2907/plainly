import { box, line, mark, soft } from "../figure-frames";
import { IN_OUT, OUT, type Move } from "../move";

// A grade next to the verdict of a judge on one reply. The verdict is in a bubble, and the two differ.
export const small = <><rect x="5" y="15" width="17" height="18" rx="2" /><path d="M9 24l3 3 6-7" /><path className={mark} d="M29 14h12a2 2 0 012 2v17l-6-3h-8a2 2 0 01-2-2V16a2 2 0 012-2z" /><path d="M32 19l7 7M39 19l-7 7" /></>;

// Each reply has a grade. The verdicts come out of the judge and line up next to the grades, and the one that differs gets a frame.
const ROWS = [{ grade: true, verdict: true }, { grade: false, verdict: false }, { grade: false, verdict: true }, { grade: true, verdict: true }];
const top = (i: number) => 20 + i * 38;
const sign = (ok: boolean, x: number, y: number) => (ok ? `M${x - 6} ${y}l4 5 8-9` : `M${x - 5} ${y - 5}l10 10M${x + 5} ${y - 5}l-10 10`);
const JUDGE = { x: 262, y: 91 };
const BUS = 196;

export const large = (
  <>
    {ROWS.map(({ grade }, i) => (
      <g key={i}>
        <path d={`M18 ${top(i) + 9}h36M18 ${top(i) + 18}h24`} strokeWidth="3" className={line} {...soft} />
        <rect x="70" y={top(i)} width="28" height="28" rx="3" />
        <path d={sign(grade, 84, top(i) + 14)} />
      </g>
    ))}
    {/* The judge is a model, drawn as a chip, and a line joins it to each verdict. */}
    <path d={`M${BUS} 91H232M${BUS} ${top(0) + 14}V${top(3) + 14}${ROWS.map((_, i) => `M172 ${top(i) + 14}H${BUS}`).join("")}`} className={line} {...soft} />
    <g data-n="judge">
      <rect x="232" y="61" width="60" height="60" rx="4" className={mark} />
      <rect x="248" y="77" width="28" height="28" rx="2" />
      <path d="M244 61v-7M262 61v-7M280 61v-7M244 121v7M262 121v7M280 121v7" />
    </g>
    {ROWS.map(({ verdict }, i) => (
      <g key={i} data-n={`verdict${i}`}>
        <path className={box} d={`M122 ${top(i)}h34a4 4 0 014 4v28l-10-4h-28a4 4 0 01-4-4V${top(i) + 4}a4 4 0 014-4z`} />
        <path d={sign(verdict, 139, top(i) + 12)} />
      </g>
    ))}
    <path data-n="differ" pathLength="1" d={`M62 ${top(2) - 5}H170V${top(2) + 33}H62Z`} strokeWidth="3" className={line} />
  </>
);

export const moves: Move[] = [
  { n: "judge", k: [{ transform: "scale(1)" }, { transform: "scale(1.08)" }, { transform: "scale(1)" }], ms: 350, from: "box" },
  ...ROWS.map((_, i): Move => ({
    n: `verdict${i}`,
    k: [{ transform: `translate(${JUDGE.x - 139}px, ${JUDGE.y - top(i) - 14}px) scale(0.3)`, opacity: 0 }, { opacity: 1, offset: 0.25 }, { transform: "none", opacity: 1 }],
    ms: 500, at: 250 + i * 250, ease: OUT, from: `139px ${top(i) + 14}px`,
  })),
  // A line of length 0 still shows its round end as a dot, so it stays hidden until it starts.
  { n: "differ", k: [{ strokeDasharray: "0 1", opacity: 0 }, { opacity: 1, offset: 0.06 }, { strokeDasharray: "1 0", opacity: 1 }], ms: 500, at: 1650, ease: IN_OUT },
];
