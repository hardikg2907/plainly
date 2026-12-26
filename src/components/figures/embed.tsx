import { box, line, mark } from "../figure-frames";

export const small = <><path d="M8 6v34h34" /><circle cx="17" cy="15" r="2.6" className={mark} /><circle cx="23" cy="20" r="2.6" className={mark} /><circle cx="16" cy="23" r="2.6" className={mark} /><circle cx="34" cy="31" r="2.6" /><circle cx="37" cy="14" r="2.6" /></>;

// A map of texts. The question stands between the texts that mean nearly the same.
export const large = (
  <>
    <path d="M24 8v152h294" />
    <path d="M24 122h294M24 84h294M24 46h294M83 8v152M142 8v152M201 8v152M260 8v152" strokeDasharray="1 5" opacity="0.6" />
    <path d="M20 122h4M20 84h4M20 46h4M83 160v4M142 160v4M201 160v4M260 160v4" />
    <circle cx="108" cy="62" r="42" strokeWidth="2" className={box} />
    <path d="M108 62L84 48M108 62L128 42M108 62L98 88M108 62L134 74" strokeDasharray="3 4" className={line} />
    <g className="fill-hero-mark stroke-hero-mark"><circle cx="84" cy="48" r="4.5" /><circle cx="128" cy="42" r="4.5" /><circle cx="98" cy="88" r="4.5" /><circle cx="134" cy="74" r="4.5" /></g>
    <circle cx="108" cy="62" r="6" strokeWidth="2" className="fill-hero stroke-hero-foreground" />
    <circle cx="238" cy="38" r="4.5" /><circle cx="262" cy="28" r="4.5" /><circle cx="272" cy="54" r="4.5" /><circle cx="248" cy="62" r="4.5" /><circle cx="292" cy="38" r="4.5" />
    <circle cx="206" cy="122" r="4.5" /><circle cx="230" cy="136" r="4.5" /><circle cx="236" cy="112" r="4.5" /><circle cx="188" cy="140" r="4.5" /><circle cx="52" cy="142" r="4.5" /><circle cx="66" cy="126" r="4.5" /><circle cx="298" cy="128" r="4.5" />
  </>
);
