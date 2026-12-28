import { box, line, mark, soft } from "../figure-frames";
import { IN_OUT, type Move } from "../move";

// A list of next tokens, and one that the form does not allow is crossed out.
export const small = <><rect x="5" y="7" width="38" height="34" rx="3" /><path d="M11 16h20M11 32h13" strokeWidth="4" /><path d="M11 24h24" strokeDasharray="2 3" /><path d="M36 21l6 6M42 21l-6 6" /></>;

const ROWS = [38, 76, 114, 152];
export const large = (
  <>
    <rect x="14" y="12" width="302" height="162" rx="4" />
    {ROWS.map((y) => <path key={y} d={`M32 ${y}h26`} strokeWidth="2.5" {...soft} />)}
    <rect x="76" y={ROWS[0]! - 9} width="188" height="18" rx="3" strokeDasharray="3 4" />
    <rect data-n="top" x="76" y={ROWS[0]! - 9} width="188" height="18" rx="3" className={box} opacity="0" />
    <path data-n="no0" pathLength={1} d={`M280 ${ROWS[0]! - 8}l16 16`} strokeWidth="2.2" className={line} />
    <path data-n="no1" pathLength={1} d={`M296 ${ROWS[0]! - 8}l-16 16`} strokeWidth="2.2" className={line} />
    <rect data-n="bar" x="76" y={ROWS[1]! - 9} width="164" height="18" rx="3" className={mark} />
    <rect data-n="bar" x="76" y={ROWS[2]! - 9} width="62" height="18" rx="3" className={box} />
    <rect data-n="bar" x="76" y={ROWS[3]! - 9} width="22" height="18" rx="3" className={box} />
    <path data-n="yes" pathLength={1} d={`M282 ${ROWS[1]}l6 7l11 -14`} strokeWidth="2.2" className={line} />
  </>
);

/** Draws a line, and hides it until then, or its round end shows as a dot. */
const ink = (n: string, ms: number, at: number): Move => ({ n, k: [{ strokeDasharray: "0 1", opacity: 0 }, { opacity: 1, offset: 0.05 }, { strokeDasharray: "1 0", opacity: 1 }], ms, at, ease: IN_OUT });
export const moves: Move[] = [
  { n: "bar", k: [{ transform: "scaleX(0)" }, { transform: "none" }], ms: 480, from: "0 50%" },
  { n: "top", k: [{ transform: "scaleX(0)", opacity: 1, easing: IN_OUT }, { transform: "none", opacity: 1, offset: 0.3 }, { transform: "none", opacity: 1, offset: 0.62, easing: IN_OUT }, { transform: "scaleX(0)", opacity: 1, offset: 0.95 }, { transform: "scaleX(0)", opacity: 0 }], ms: 1600, ease: "linear", from: "0 50%" },
  ink("no0", 200, 620),
  ink("no1", 200, 800),
  ink("yes", 320, 1520),
];
