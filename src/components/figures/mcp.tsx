import { box, line, mark, soft } from "../figure-frames";
import { IN_OUT, type Move, SETTLE } from "../move";

// Three apps push the same plug into one server.
export const small = <><rect x="6" y="7" width="13" height="34" rx="2" className={mark} />{[13, 24, 35].map((y) => <path key={y} d={`M19 ${y - 2}h8M19 ${y + 2}h8M27 ${y - 4}v8M27 ${y}h8M35 ${y - 4}h8v8h-8z`} />)}</>;

/** The wire grows with the plug, so that it never runs into its app. */
const Plug = ({ n, y }: { n: string; y: number }) => (
  <>
  <path data-n={`w${n}`} d={`M78 ${y}h56`} />
  <g data-n={n}><rect x="134" y={y - 14} width="32" height="28" rx="4" className={box} /><path d={`M166 ${y - 6}h28M166 ${y + 6}h28`} strokeWidth="3" className={line} /></g>
  </>
);

// The server stands at the left, as in the pictures of the lesson.
export const large = (
  <g transform="matrix(-1 0 0 1 330 0)">
    {[34, 92, 150].map((y) => <g key={y}><rect x="18" y={y - 20} width="60" height="40" rx="4" /><path d={`M30 ${y - 6}h36M30 ${y + 6}h22`} {...soft} /></g>)}
    <rect x="194" y="14" width="78" height="156" rx="6" className={box} />
    <path d="M214 40h38M214 92h38M214 144h38" strokeWidth="3" className={line} />
    <Plug n="p0" y={34} />
    <Plug n="p1" y={92} />
    <Plug n="p2" y={150} />
  </g>
);

const slide = (i: number) => ({ ms: 700, at: 200 + i * 420, ease: i === 2 ? SETTLE : IN_OUT });
export const moves: Move[] = [0, 1, 2].flatMap((i) => [
  { n: `p${i}`, k: [{ transform: "translateX(-38px)" }, { transform: "translateX(-38px)", offset: 0.12 }, { transform: "none" }], ...slide(i) },
  // 18 of 56 is what is left of the wire when the plug is 38 away.
  { n: `wp${i}`, k: [{ transform: "scaleX(.32)" }, { transform: "scaleX(.32)", offset: 0.12 }, { transform: "none" }], from: "0 50%", ...slide(i) },
]);
