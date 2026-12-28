import { box, line, mark, soft } from "../figure-frames";

// A list of next tokens, and one that the form does not allow is crossed out.
export const small = <><rect x="5" y="7" width="38" height="34" rx="3" /><path d="M11 16h20M11 32h13" strokeWidth="4" /><path d="M11 24h24" strokeDasharray="2 3" /><path d="M36 21l6 6M42 21l-6 6" /></>;

const ROWS = [38, 76, 114, 152];
export const large = (
  <>
    <rect x="14" y="12" width="302" height="162" rx="4" />
    {ROWS.map((y) => <path key={y} d={`M32 ${y}h26`} strokeWidth="2.5" {...soft} />)}
    <rect x="76" y={ROWS[0]! - 9} width="188" height="18" rx="3" strokeDasharray="3 4" />
    <path d={`M280 ${ROWS[0]! - 8}l16 16M296 ${ROWS[0]! - 8}l-16 16`} strokeWidth="2.2" className={line} />
    <rect x="76" y={ROWS[1]! - 9} width="164" height="18" rx="3" className={mark} />
    <rect x="76" y={ROWS[2]! - 9} width="62" height="18" rx="3" className={box} />
    <rect x="76" y={ROWS[3]! - 9} width="22" height="18" rx="3" className={box} />
    <path d={`M282 ${ROWS[1]}l6 7l11 -14`} strokeWidth="2.2" className={line} />
  </>
);
