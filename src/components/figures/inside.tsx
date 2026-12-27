import { box, mark } from "../figure-frames";

// Lines of different weight from several tokens into one.
export const small = <><rect x="4" y="5" width="9" height="9" rx="2" /><rect x="4" y="20" width="9" height="9" rx="2" /><rect x="4" y="35" width="9" height="9" rx="2" /><rect x="33" y="18" width="12" height="12" rx="2" className={mark} /><path d="M13 39L33 27" /><path d="M13 24H33" strokeWidth="3.2" /><path d="M13 10L33 21" /></>;

export const large = <><rect x="40" y="16" width="60" height="28" rx="3" /><rect x="40" y="62" width="60" height="28" rx="3" /><rect x="40" y="108" width="60" height="28" rx="3" /><rect x="40" y="150" width="60" height="28" rx="3" /><rect x="220" y="70" width="80" height="44" rx="3" strokeWidth="2" className={box} /><path d="M100 30L220 80M100 122L220 100M100 164L220 108" /><path d="M100 76L220 92" strokeWidth="5" /></>;
