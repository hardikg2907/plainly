import { box, line, mark, soft } from "../figure-frames";

export const small = <><path d="M10 12l12 8 14 6M10 12l2 17 13 11 11-14M22 20L12 29M22 20l3 20M22 20L38 9l-2 17" /><g className="fill-background"><circle cx="12" cy="29" r="2.4" /><circle cx="25" cy="40" r="2.4" /><circle cx="38" cy="9" r="2.4" /></g><path d="M10 12l12 8 14 6" className="stroke-primary-ink" strokeWidth="2.6" /><circle cx="10" cy="12" r="2.6" className={mark} /><circle cx="22" cy="20" r="2.6" className={mark} /><circle cx="36" cy="26" r="3.4" className={mark} /></>;

export const large = (
  <>
    <path d="M24 30L70 52 58 104 24 136M70 52L112 26 160 40M58 104L104 88 112 26M58 104L96 146 24 136M96 146L148 126 104 88 160 40M148 126L196 146M160 40L204 78 148 126M196 146L204 78" {...soft} />
    <g className="fill-hero"><circle cx="58" cy="104" r="4.5" /><circle cx="24" cy="136" r="4.5" /><circle cx="112" cy="26" r="4.5" /><circle cx="160" cy="40" r="4.5" /><circle cx="96" cy="146" r="4.5" /><circle cx="196" cy="146" r="4.5" /></g>
    <path d="M24 30L70 52 104 88 148 126" strokeWidth="3" className={line} />
    <g className="fill-hero-mark stroke-hero-mark"><circle cx="24" cy="30" r="5" /><circle cx="70" cy="52" r="5" /><circle cx="104" cy="88" r="5" /></g>
    <circle cx="148" cy="126" r="13" strokeWidth="2" className={box} /><circle cx="148" cy="126" r="5" className="fill-hero-mark stroke-hero-mark" />
    <path d="M232 8v168" strokeDasharray="5 5" />
    <path d="M262 34L304 58 276 102 310 142 262 156 276 102" strokeDasharray="1 5" opacity="0.8" />
    <g opacity="0.55"><circle cx="262" cy="34" r="4.5" /><circle cx="304" cy="58" r="4.5" /><circle cx="276" cy="102" r="4.5" /><circle cx="310" cy="142" r="4.5" /><circle cx="262" cy="156" r="4.5" /></g>
  </>
);
