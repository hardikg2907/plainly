import { box, line, mark, soft } from "../figure-frames";
import { SETTLE, type Move } from "../move";

// Tries of one call on a line of time, each wait longer than the one before.
export const small = <><path d="M6 36h36" /><path d="M9 36V14M16 36V14M27 36V20" /><path d="M42 36V24" strokeDasharray="3 3" /><circle cx="9" cy="12" r="2.5" /><circle cx="16" cy="12" r="2.5" /><circle cx="27" cy="18" r="2.5" /></>;

// Tries on a line of time, each after a longer wait. All fail but the last.
const AT = [35, 67, 109, 171, 273];
export const large = (
  <>
    <path d="M22 116h288" />
    {AT.map((x, i) => (
      <g key={x}>
        <rect data-n={`try${i}`} x={x} y={82} width="22" height="34" rx="2" className={i < 4 ? box : mark} />
        {i < 4 ? <path data-n={`end${i}`} d={`M${x + 5} 56l12 12M${x + 17} 56l-12 12`} strokeWidth="2" className={line} /> : <path data-n={`end${i}`} d={`M${x + 3} 62l6 7l11 -14`} strokeWidth="2.5" className={line} />}
      </g>
    ))}
    <path data-n="wait0" d="M59 132h6M59 128v8M65 128v8" {...soft} />
    <path data-n="wait1" d="M91 132h16M91 128v8M107 128v8" {...soft} />
    <path data-n="wait2" d="M133 132h36M133 128v8M169 128v8" {...soft} />
    <path data-n="wait3" d="M195 132h76M195 128v8M271 128v8" {...soft} />
  </>
);

// Each wait lasts twice as long as the one before.
const TRY_AT = [0, 110, 330, 770, 1650];
export const moves: Move[] = [
  ...TRY_AT.map((at, i): Move => ({ n: `try${i}`, k: [{ transform: "scaleY(0)" }, { transform: "none" }], ms: 160, at, from: "50% 100%" })),
  ...TRY_AT.map((at, i): Move => ({ n: `end${i}`, k: [{ transform: "scale(0)" }, { transform: "none" }], ms: i < 4 ? 160 : 250, at: at + 100, ease: SETTLE, from: "box" })),
  ...TRY_AT.slice(1).map((end, i): Move => ({ n: `wait${i}`, k: [{ transform: "scaleX(0)" }, { transform: "none" }], ms: end - TRY_AT[i]!, at: TRY_AT[i], ease: "linear", from: "0 50%" })),
];
