import { line, mark, soft } from "../figure-frames";
import { IN_OUT, SETTLE, type Move } from "../move";

// A fall of cases, what luck can add to it, and the limit that it then passes.
export const small = <><path d="M6 8v24h36" /><rect x="6" y="14" width="16" height="11" className={mark} /><path d="M22 14h16v11H22M27 25l8-11M22 22l6-8M33 25l5-7" /><path d="M32 8v24" strokeWidth="2.6" /><path d="M20 39l4 4 7-7" /></>;

// The part with stripes is what luck can add. It reaches past the post, so the third of the three ways out is marked.
export const large = (
  <>
    <path d="M30 20v92h276" />
    <path d="M30 112v7M80 112v5M130 112v5M180 112v5M230 112v5M280 112v5" {...soft} />
    <rect data-n="net" x="30" y="52" width="96" height="36" className="fill-hero-mark stroke-hero-mark" />
    <g data-n="luck">
      <rect x="126" y="52" width="112" height="36" />
      <path d="M126 70l18-18M126 88l36-36M144 88l36-36M162 88l36-36M180 88l36-36M198 88l36-36M216 88l22-22" {...soft} />
    </g>
    <path data-n="post" d="M196 30v82" strokeWidth="4" className={line} />
    <rect x="84" y="134" width="40" height="36" rx="5" />
    <g transform="translate(92 140)" {...soft}><path d="M14.5 21.7a.5.5 0 0 0 .9 0l6.5-19a.5.5 0 0 0-.6-.6l-19 6.5a.5.5 0 0 0 0 .9l7.9 3.2a2 2 0 0 1 1.1 1.1zM21.9 2.1L10.9 13.1" /></g>
    <rect x="144" y="134" width="40" height="36" rx="5" />
    <g {...soft}><circle cx="164" cy="152" r="11" /><path d="M156 144l16 16" /></g>
    <g data-n="ask">
      <rect x="204" y="134" width="40" height="36" rx="5" className={mark} />
      <path d="M217 147a7 6 0 1 1 9 6c-2 1-2 2-2 4M224 164v.1" strokeWidth="2.6" className={line} />
    </g>
  </>
);

export const moves: Move[] = [
  { n: "net", k: [{ transform: "scaleX(0)" }, { transform: "none" }], ms: 500, ease: IN_OUT, from: "30px 70px" },
  { n: "post", k: [{ transform: "translateY(-28px)", opacity: 0 }, { transform: "none", opacity: 1 }], ms: 350, at: 450, ease: SETTLE },
  { n: "luck", k: [{ transform: "scaleX(0)" }, { transform: "none" }], ms: 900, at: 900, ease: IN_OUT, from: "126px 70px" },
  { n: "ask", k: [{ transform: "scale(0)" }, { transform: "none" }], ms: 380, at: 1800, ease: SETTLE, from: "box" },
];
