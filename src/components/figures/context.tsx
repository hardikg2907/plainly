import { box, line, mark, soft } from "../figure-frames";
import { type Move, OUT, SETTLE } from "../move";

// The context as a stack in its window. Old results shrink to one line each, so a new part fits in.
export const small = <><rect x="9" y="5" width="30" height="38" rx="4" /><path d="M14 12h20M14 17h20" /><rect x="14" y="22" width="20" height="6" rx="1.5" /><rect x="14" y="32" width="20" height="6" rx="1.5" className={mark} /></>;

export const large = (
  <>
    <rect x="95" y="10" width="140" height="164" rx="8" />
    <rect x="106" y="20" width="60" height="16" rx="3" /><rect x="170" y="20" width="54" height="16" rx="3" />
    <path d="M114 28h34M178 28h28" {...soft} />
    <rect x="106" y="42" width="118" height="12" rx="6" />
    <g data-n="old"><path d="M106 61h118" strokeWidth="3" className={line} /></g>
    <g data-n="old2"><path d="M106 69h118" strokeWidth="3" className={line} /></g>
    <g data-n="rest">
      <rect x="106" y="76" width="118" height="24" rx="3" /><path d="M114 85h88M114 92h62" {...soft} />
      <rect x="106" y="105" width="118" height="24" rx="3" /><path d="M114 114h70M114 121h92" {...soft} />
    </g>
    <g data-n="new"><rect x="106" y="135" width="118" height="28" rx="3" className={box} /><path d="M114 145h84M114 153h56" className={line} /></g>
    <path d="M58 149h24M75 142l7 7-7 7" data-n="new" />
  </>
);

export const moves: Move[] = [
  { n: "old", k: [{ transform: "scaleY(6)" }, { transform: "scaleY(6)", offset: 0.25 }, { transform: "none" }], ms: 700, ease: OUT, from: "165px 59.5px" },
  { n: "old2", k: [{ transform: "translateY(13px) scaleY(6)" }, { transform: "translateY(13px) scaleY(6)", offset: 0.25 }, { transform: "none" }], ms: 700, at: 150, ease: OUT, from: "165px 67.5px" },
  { n: "rest", k: [{ transform: "translateY(26px)" }, { transform: "translateY(26px)", offset: 0.25 }, { transform: "none" }], ms: 700, at: 150, ease: OUT },
  { n: "new", k: [{ transform: "translateX(-60px)", opacity: 0 }, { opacity: 1, offset: 0.3 }, { transform: "none", opacity: 1 }], ms: 700, at: 850, ease: SETTLE },
];
