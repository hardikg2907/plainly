import { box, line, soft } from "../figure-frames";
import { IN_OUT, type Move } from "../move";

// A request goes to the model, and a reply comes back.
export const small = <><rect x="4" y="14" width="12" height="20" rx="3" /><rect x="32" y="14" width="12" height="20" rx="3" /><path d="M19 19h10M26 16l3 3-3 3" /><path d="M29 30H19M22 27l-3 3 3 3" /></>;

// The request goes right as a set of fields, one of them marked, and the reply comes back with its own.
export const large = (
  <>
    <rect x="18" y="44" width="62" height="96" rx="4" />
    <rect x="250" y="44" width="62" height="96" rx="4" />
    <path d="M32 78h34M32 92h34M32 106h34" {...soft} />
    <path d="M266 92h30M281 77v30M270 81l22 22M292 81l-22 22" {...soft} />
    <path d="M86 58h152M230 52l8 6-8 6" />
    <path d="M244 126H92M100 120l-8 6 8 6" />
    <rect x="114" y="14" width="100" height="38" rx="3" />
    <rect x="122" y="21" width="62" height="9" rx="2" className={box} />
    <path d="M122 40h84" strokeWidth="3" className={line} />
    <rect x="114" y="132" width="100" height="42" rx="3" />
    <path d="M122 144h84M122 154h56" strokeWidth="3" className={line} />
    <rect x="122" y="160" width="44" height="9" rx="2" className={box} />
    <g data-n="m1" opacity="0"><rect x="92" y="70" width="40" height="13" rx="2" /><path d="M99 76.5h26" {...soft} /></g>
    <g data-n="m2" opacity="0"><rect x="92" y="86" width="40" height="13" rx="2" className={box} /><path d="M99 92.5h18" className={line} /></g>
    <g data-n="m3" opacity="0"><rect x="92" y="102" width="40" height="13" rx="2" /><path d="M99 108.5h22" {...soft} /></g>
    <g data-n="m4" opacity="0"><rect x="92" y="86" width="40" height="13" rx="2" className={box} /><path d="M99 92.5h26" className={line} /></g>
  </>
);

const HERE = "none", THERE = "translateX(106px)";
/** One place of a message slip at a time in milliseconds. */
const slip = (n: string, ...path: [number, string, number][]): Move => ({ n, k: path.map(([t, transform, opacity]) => ({ offset: t / 2000, transform, opacity, easing: IN_OUT })), ms: 2000, ease: "linear" });

export const moves: Move[] = [
  slip("m1", [0, HERE, 0], [80, HERE, 1], [480, THERE, 1], [560, THERE, 0], [820, HERE, 0], [920, HERE, 1], [1040, HERE, 1], [1500, THERE, 1], [1580, THERE, 0], [2000, THERE, 0]),
  slip("m2", [0, THERE, 0], [480, THERE, 0], [560, THERE, 1], [960, HERE, 1], [1040, HERE, 1], [1500, THERE, 1], [1580, THERE, 0], [2000, THERE, 0]),
  slip("m3", [0, HERE, 0], [860, HERE, 0], [960, HERE, 1], [1040, HERE, 1], [1500, THERE, 1], [1580, THERE, 0], [2000, THERE, 0]),
  slip("m4", [0, THERE, 0], [1520, THERE, 0], [1580, THERE, 1], [1900, HERE, 1], [2000, HERE, 0]),
];
