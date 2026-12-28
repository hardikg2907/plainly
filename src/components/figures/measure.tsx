import { line, mark, soft } from "../figure-frames";
import { IN_OUT, SETTLE, type Move } from "../move";

export const small = <><path d="M8 6v34h34" /><path d="M12 33l8-7 7 3 12-15" /><circle cx="39" cy="14" r="2.8" className={mark} /></>;

// The same test after each change. The marked part is what the last change brought.
export const large = (
  <>
    <path d="M22 8v154h298"/><path {...soft} strokeDasharray="1 6" d="M22 122h298M22 82h298M22 42h298"/>
    <g data-n="area"><path className="fill-hero-mark/18" stroke="none" d="M198 106L248 68 298 34V162H198z"/></g>
    <g data-n="line"><path pathLength={1} d="M48 136L98 124 148 128 198 106"/></g>
    <g data-n="up"><path strokeWidth="3" className={line} pathLength={1} d="M198 106L248 68 298 34"/></g>
    <g data-n="d0"><circle className="fill-hero" cx="48" cy="136" r="4.5"/></g>
    <g data-n="d1"><circle className="fill-hero" cx="98" cy="124" r="4.5"/></g>
    <g data-n="d2"><circle className="fill-hero" cx="148" cy="128" r="4.5"/></g>
    <g data-n="d3"><circle className="fill-hero" cx="198" cy="106" r="4.5"/></g>
    <g data-n="d4"><circle className="fill-hero" cx="248" cy="68" r="5"/></g>
    <g data-n="d5"><circle className="fill-hero-mark stroke-hero-mark" cx="298" cy="34" r="7"/></g>
  </>
);

export const moves: Move[] = [
  { n: "line", k: "draw", ms: 620, ease: "linear" },
  { n: "up", k: "draw", ms: 460, at: 640, ease: IN_OUT },
  { n: "d0", k: [{ transform: "scale(0)" }, { transform: "none" }], ms: 420, ease: SETTLE, from: "box" },
  { n: "d1", k: [{ transform: "scale(0)" }, { transform: "none" }], ms: 420, at: 190, ease: SETTLE, from: "box" },
  { n: "d2", k: [{ transform: "scale(0)" }, { transform: "none" }], ms: 420, at: 390, ease: SETTLE, from: "box" },
  { n: "d3", k: [{ transform: "scale(0)" }, { transform: "none" }], ms: 420, at: 600, ease: SETTLE, from: "box" },
  { n: "d4", k: [{ transform: "scale(0)" }, { transform: "none" }], ms: 420, at: 800, ease: SETTLE, from: "box" },
  { n: "d5", k: [{ transform: "scale(0)" }, { transform: "none" }], ms: 420, at: 1040, ease: SETTLE, from: "box" },
  { n: "area", k: [{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0 0 0)" }], ms: 620, at: 700 },
];
