import { box, mark, soft } from "../figure-frames";
import { OUT, SETTLE, type Move } from "../move";

// A large table that stays, and two thin ones next to it.
export const small = <><rect x="5" y="14" width="22" height="22" /><rect x="31" y="14" width="5" height="22" className={mark} /><rect x="39" y="14" width="5" height="22" className={mark} /></>;

const PLACES = [0, 1, 2, 3];
// The thin tables fill with numbers, and then their product lies on the large one as a thin layer. The large one does not move.
export const large = (
  <>
    <rect x="40" y="38" width="132" height="132" />
    <path d="M40 71h132M40 104h132M40 137h132M73 38v132M106 38v132M139 38v132" opacity=".35" />
    <rect data-n="film" x="50" y="28" width="132" height="132" className={box} />
    <rect x="208" y="38" width="24" height="132" />
    {PLACES.map((i) => <path key={i} data-n={`cell${i}`} d={`M220 ${47 + i * 33}v15`} strokeWidth="10" {...soft} />)}
    <rect x="256" y="38" width="56" height="24" />
    {PLACES.map((i) => <path key={i} data-n={`cell${i + 4}`} d={`M${264 + i * 13} 50h1`} strokeWidth="9" {...soft} />)}
  </>
);

export const moves: Move[] = [
  ...[...PLACES, 4, 5, 6, 7].map((i): Move => ({ n: `cell${i}`, k: [{ transform: "scale(0)", opacity: 0 }, { transform: "none", opacity: 0.7 }], ms: 320, at: i * 90, ease: SETTLE, from: "box" })),
  { n: "film", k: [{ transform: "translate(34px,-16px)", opacity: 0 }, { transform: "none", opacity: 1 }], ms: 800, at: 900, ease: OUT },
];
