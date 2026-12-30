import { box, line, mark, soft } from "../figure-frames";
import { IN_OUT, type Move, OUT } from "../move";

// A small coin passes the opening of the wall, and a large one stops in front of it.
export const small = <><path d="M5 41h38" /><path d="M21 5v20" className="stroke-primary-ink" strokeWidth="3" /><circle cx="11" cy="35" r="6" /><circle cx="34" cy="31" r="10" className={mark} /></>;

const Coin = ({ n, x, r }: { n: string; x: number; r: number }) => (
  <g data-n={n}><circle className={r > 20 ? box : "fill-hero"} cx={x} cy={150 - r} r={r} strokeWidth={r > 20 ? 2 : undefined} /><path className={line} strokeWidth="2.4" d={`M${x} ${150 - r * 1.45}v${r * 0.9}`} /></g>
);

export const large = (
  <>
    <path d="M10 150h310" {...soft} />
    <path d="M128 16v98" strokeWidth="5" className={line} />
    <Coin n="c0" x={34} r={13} />
    <Coin n="c1" x={76} r={13} />
    <Coin n="c2" x={166} r={34} />
    <g data-n="ask">
      <rect className="fill-hero" x="226" y="22" width="86" height="82" rx="4" />
      <path d="M240 40h42M240 54h56" {...soft} />
      <rect x="240" y="72" width="26" height="18" rx="3" className={box} strokeWidth="2" />
      <rect x="274" y="72" width="26" height="18" rx="3" />
      <path d="M247 81l4 4 8-8" strokeWidth="2.4" className={line} />
    </g>
  </>
);

const roll = (from: number, at: number) => ({ k: [{ transform: `translateX(${from}px)`, opacity: 0 }, { opacity: 1, offset: 0.15 }, { transform: "none", opacity: 1 }], ms: 900, at, ease: IN_OUT });
export const moves: Move[] = [
  { n: "c0", ...roll(230, 0) },
  { n: "c1", ...roll(190, 350) },
  // The large one touches the wall and goes back a little.
  { n: "c2", k: [{ transform: "translateX(110px)", opacity: 0 }, { opacity: 1, offset: 0.15 }, { transform: "translateX(-1.5px)", offset: 0.72 }, { transform: "translateX(9px)", offset: 0.86 }, { transform: "none" }], ms: 1000, at: 850, ease: IN_OUT },
  { n: "ask", k: [{ transform: "translateY(12px)", opacity: 0 }, { transform: "none", opacity: 1 }], ms: 420, at: 1800, ease: OUT },
];
