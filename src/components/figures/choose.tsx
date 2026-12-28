import { box, dots, line, soft } from "../figure-frames";

// Three models as bars, and the limit that one of them passes.
export const small = <><path d="M5 42h38" /><rect x="9" y="28" width="7" height="14" /><rect x="21" y="14" width="7" height="28" className={box} /><rect x="33" y="24" width="7" height="18" /><path d="M5 20h38" {...dots} /></>;

// One test set goes to each model, and a line marks what is good enough.
export const large = (
  <>
    <rect x="18" y="38" width="68" height="104" rx="4" />
    <path d="M30 56h44M30 72h44M30 88h44M30 104h44M30 120h28" {...soft} />
    <path d="M94 90h30M116 82l9 8-9 8" />
    <path d="M140 158h172" />
    <rect x="150" y="96" width="18" height="62" />
    <rect x="178" y="78" width="18" height="80" />
    <rect x="206" y="84" width="18" height="74" />
    <rect x="234" y="34" width="18" height="124" rx="2" className={box} />
    <rect x="262" y="90" width="18" height="68" />
    <rect x="290" y="120" width="18" height="38" />
    <path d="M140 56h172" {...dots} />
    <path d="M230 24h26" strokeWidth="3" className={line} />
  </>
);
