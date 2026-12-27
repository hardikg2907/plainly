import { box, mark } from "../figure-frames";

// Three tokens that lead into one.
export const small = <><rect x="4" y="8" width="10" height="10" rx="2" /><rect x="4" y="30" width="10" height="10" rx="2" /><rect x="32" y="19" width="12" height="12" rx="2" className={mark} /><path d="M14 13l18 10M14 35l18 -8" /></>;

export const large = <><rect x="40" y="20" width="60" height="30" rx="3" /><rect x="40" y="130" width="60" height="30" rx="3" /><rect x="210" y="70" width="80" height="40" rx="3" strokeWidth="2" className={box} /><path d="M100 35l110 50M100 145l110 -50" /></>;
