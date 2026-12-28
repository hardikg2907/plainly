import { box, line, mark, soft } from "../figure-frames";

// Tries of one call on a line of time, each wait longer than the one before.
export const small = <><path d="M6 36h36" /><path d="M9 36V14M16 36V14M27 36V20" /><path d="M42 36V24" strokeDasharray="3 3" /><circle cx="9" cy="12" r="2.5" /><circle cx="16" cy="12" r="2.5" /><circle cx="27" cy="18" r="2.5" /></>;

// Tries on a line of time, each after a longer wait. All fail but the last.
const AT = [35, 67, 109, 171, 273];
export const large = (
  <>
    <path d="M22 116h288" />
    {AT.map((x, i) => (
      <g key={x}>
        <rect x={x} y={82} width="22" height="34" rx="2" className={i < 4 ? box : mark} />
        {i < 4 ? <path d={`M${x + 5} 56l12 12M${x + 17} 56l-12 12`} strokeWidth="2" className={line} /> : <path d={`M${x + 3} 62l6 7l11 -14`} strokeWidth="2.5" className={line} />}
      </g>
    ))}
    <path d="M59 132h6M59 128v8M65 128v8M91 132h16M91 128v8M107 128v8M133 132h36M133 128v8M169 128v8M195 132h76M195 128v8M271 128v8" {...soft} />
  </>
);
