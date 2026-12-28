import { box, dots, line, mark, soft } from "../figure-frames";
import { IN_OUT, type Move, SETTLE } from "../move";

// A line of text cut into tokens, each with its number under it.
export const small = <><rect x="4" y="10" width="12" height="14" rx="2" /><rect x="19" y="10" width="17" height="14" rx="2" className={mark} /><rect x="39" y="10" width="5" height="14" rx="1.5" /><path d="M10 27v4M27.5 27v4M41.5 27v4M6 37h8M23 37h9M40 37h3" /></>;

// Two parts join into one token, and each token of the line gets one number.
export const large = (
  <>
    <g data-n="left"><rect x="62" y="14" width="38" height="28" rx="3" /><path d="M72 28h18" {...soft} /></g>
    <g data-n="right"><rect x="106" y="14" width="38" height="28" rx="3" /><path d="M116 28h18" {...soft} /></g>
    <path d="M81 46C81 60 103 54 103 68M125 46C125 60 103 54 103 68" {...dots} />
    <g data-n="one"><rect x="62" y="72" width="82" height="30" rx="3" strokeWidth="2" className={box} /><path d="M76 87h54" strokeWidth="3" className={line} /></g>
    <rect x="16" y="72" width="40" height="30" rx="3" /><rect x="150" y="72" width="82" height="30" rx="3" /><rect x="238" y="72" width="54" height="30" rx="3" /><rect x="298" y="72" width="16" height="30" rx="3" />
    <path d="M26 87h20M164 87h54M250 87h30" {...soft} />
    <path d="M36 106v26M103 106v26M191 106v26M265 106v26M306 106v26" {...dots} />
    <g data-n="ids"><rect x="18" y="138" width="36" height="24" rx="2" /><rect x="162" y="138" width="58" height="24" rx="2" /><rect x="244" y="138" width="42" height="24" rx="2" /><rect x="297" y="138" width="18" height="24" rx="2" />
    <rect x="77" y="138" width="52" height="24" rx="2" strokeWidth="2" className={box} />
    <path d="M28 150h16M176 150h30M256 150h18M303 150h6" {...soft} />
    <path d="M91 150h24" strokeWidth="3" className={line} /></g>
  </>
);

export const moves: Move[] = [
  { n: "left", k: [{ transform: "none" }, { transform: "translateX(3px)", offset: 0.35 }, { transform: "translate(3px, 30px)", offset: 0.6 }, { transform: "none" }], ms: 1300, ease: IN_OUT },
  { n: "right", k: [{ transform: "none" }, { transform: "translateX(-3px)", offset: 0.35 }, { transform: "translate(-3px, 30px)", offset: 0.6 }, { transform: "none" }], ms: 1300, ease: IN_OUT },
  { n: "one", k: [{ transform: "scale(.8)", opacity: 0 }, { transform: "none", opacity: 1 }], ms: 700, at: 620, ease: SETTLE, from: "box" },
  { n: "ids", k: [{ transform: "translateY(-30px)", opacity: 0 }, { transform: "none", opacity: 1 }], ms: 420, at: 1050 },
];
