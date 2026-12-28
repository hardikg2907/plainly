import { box, line, mark, soft } from "../figure-frames";
import { IN_OUT, type Move } from "../move";

export const small = <><rect x="6" y="7" width="17" height="25" rx="2" /><path d="M10 14h9M10 25h6" /><path d="M10 19.5h9" className="stroke-primary-ink" /><path d="M19 19.5h9" strokeDasharray="2 3" /><rect x="28" y="12" width="14" height="15" rx="2" className={mark} /><path d="M31.5 19.5l2.5 2.5 4.5-5" className="stroke-primary-ink" /><path d="M6 41h36" /></>;

// An answer with three claims. Two of them lead back to a line on the page, and the third has no line.
export const large = (
  <>
    <rect className="fill-hero" x="8" y="8" width="112" height="164" rx="4"/><path {...soft} d="M22 24h52"/><path {...soft} d="M22 40h84"/><path {...soft} d="M22 72h84"/><path {...soft} d="M22 88h64"/><path {...soft} d="M22 120h84"/><path {...soft} d="M22 136h70"/><path {...soft} d="M22 152h46"/><path strokeWidth="3" className={line} d="M22 56h80"/><path strokeWidth="3" className={line} d="M22 104h66"/>
    <g data-n="w0"><path className={line} pathLength={1} strokeWidth="1.8" d="M112 56C160 56 158 44 200 44"/></g>
    <g data-n="w1"><path className={line} pathLength={1} strokeWidth="1.8" d="M98 104C160 104 158 86 200 86"/></g>
    <rect strokeWidth="2" className={box} x="206" y="24" width="116" height="40" rx="4"/><rect strokeWidth="2" className={box} x="206" y="66" width="116" height="40" rx="4"/>
    <g data-n="bad"><rect className="fill-hero" x="206" y="108" width="116" height="40" rx="4"/><path {...soft} d="M218 128h54"/></g>
    <path {...soft} d="M218 44h54"/><path {...soft} d="M218 86h54"/>
    <g data-n="y0"><path strokeWidth="3" className={line} pathLength={1} d="M290 44l6 6 11-13"/></g>
    <g data-n="y1"><path strokeWidth="3" className={line} pathLength={1} d="M290 86l6 6 11-13"/></g>
    <g data-n="n"><path strokeWidth="3" d="M292 121l13 13M305 121l-13 13"/></g>
  </>
);

export const moves: Move[] = [
  { n: "w0", k: "draw", ms: 420, ease: IN_OUT },
  { n: "y0", k: "draw", ms: 240, at: 420 },
  { n: "w1", k: "draw", ms: 420, at: 480, ease: IN_OUT },
  { n: "y1", k: "draw", ms: 240, at: 900 },
  { n: "n", k: [{ transform: "scale(2.2)", opacity: 0 }, { transform: "none", opacity: 1 }], ms: 260, at: 1160, ease: "cubic-bezier(.4,0,1,1)", from: "box" },
  { n: "bad", k: [{ transform: "none" }, { transform: "translateX(-6px)", offset: 0.25 }, { transform: "translateX(5px)", offset: 0.5 }, { transform: "translateX(-3px)", offset: 0.75 }, { transform: "none" }], ms: 340, at: 1400, ease: "linear" },
];
