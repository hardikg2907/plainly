import { box, line, soft } from "../figure-frames";

// Tries of one call on a line of time, each wait longer than the one before.
export const small = <><path d="M6 36h36" /><path d="M9 36V14M16 36V14M27 36V20" /><path d="M42 36V24" strokeDasharray="3 3" /><circle cx="9" cy="12" r="2.5" /><circle cx="16" cy="12" r="2.5" /><circle cx="27" cy="18" r="2.5" /></>;

// The calls of each second when all wait the same doubled times: five groups, and the part that the server answers is marked.
const BARS = [[0, 130], [1, 117], [3, 104], [7, 91], [15, 78]] as const;
export const large = (
  <>
    <path d="M22 160h288" />
    {BARS.map(([second, high]) => (
      <g key={second}>
        <rect x={28 + second * 17.6} y={160 - high} width="11" height={high} rx="1.5" />
        <rect x={28 + second * 17.6} y={147} width="11" height="13" className={box} />
      </g>
    ))}
    <path d="M22 147h288" strokeDasharray="4 4" {...soft} />
    <path d="M34 172h17M51 168v8M62 172h35M97 168v8M108 172h70M178 168v8M189 172h111" strokeWidth="2" className={line} />
  </>
);
