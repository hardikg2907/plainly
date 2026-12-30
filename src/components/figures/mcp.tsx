import { box, line, mark, soft } from "../figure-frames";
import { IN_OUT, type Move, SETTLE } from "../move";

// Three apps push the same plug into one server.
export const small = <><rect x="29" y="7" width="13" height="34" rx="2" className={mark} /><path d="M6 13h11M17 9.5v7M17 11h6M17 15h6M6 24h11M17 20.5v7M17 22h6M17 26h6M6 35h11M17 31.5v7M17 33h6M17 37h6" /></>;

const Plug = ({ n, y }: { n: string; y: number }) => (
  <g data-n={n}><path d={`M78 ${y}h56`} /><rect x="134" y={y - 14} width="32" height="28" rx="4" className={box} /><path d={`M166 ${y - 6}h28M166 ${y + 6}h28`} strokeWidth="3" className={line} /></g>
);

export const large = (
  <>
    {[34, 92, 150].map((y) => <g key={y}><rect x="18" y={y - 20} width="60" height="40" rx="4" /><path d={`M30 ${y - 6}h36M30 ${y + 6}h22`} {...soft} /></g>)}
    <rect x="194" y="14" width="78" height="156" rx="6" className={box} />
    <path d="M214 40h38M214 92h38M214 144h38" strokeWidth="3" className={line} />
    <Plug n="p0" y={34} />
    <Plug n="p1" y={92} />
    <Plug n="p2" y={150} />
  </>
);

export const moves: Move[] = [0, 1, 2].map((i) => ({ n: `p${i}`, k: [{ transform: "translateX(-38px)" }, { transform: "translateX(-38px)", offset: 0.12 }, { transform: "none" }], ms: 700, at: 200 + i * 420, ease: i === 2 ? SETTLE : IN_OUT }));
