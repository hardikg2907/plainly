import { box, dots, line, mark, soft } from "../figure-frames";

export const small = <><path d="M6 38h36" /><rect x="8" y="12" width="7" height="26" className={mark} /><rect x="19" y="24" width="7" height="14" /><rect x="30" y="31" width="7" height="7" /></>;

// A text with one open place, and the likely words for it. The tallest bar is taken.
export const large = (
  <>
    <rect x="12" y="34" width="132" height="116" rx="3" />
    <path d="M24 52h28M60 52h36M104 52h28M24 70h40M72 70h20M100 70h30M24 88h22M54 88h34M96 88h36M24 106h30M62 106h14" {...soft} />
    <rect x="85" y="97" width="47" height="18" rx="2" strokeWidth="2" className={box} />
    <path d="M24 124h44M76 124h26M24 138h30" strokeDasharray="2 4" opacity="0.45" />
    <path d="M148 106C172 106 158 60 184 60" {...dots} />
    <path d="M176 20h142M176 56h142M176 92h142M176 128h142" strokeDasharray="1 5" opacity="0.6" />
    <path d="M176 164h142" />
    <rect x="188" y="26" width="24" height="138" strokeWidth="2" className={box} />
    <rect x="221" y="88" width="24" height="76" /><rect x="254" y="122" width="24" height="42" /><rect x="287" y="146" width="24" height="18" />
    <path d="M188 174h24" strokeWidth="3" className={line} />
    <path d="M221 174h24M254 174h18M287 174h22" {...soft} />
  </>
);
