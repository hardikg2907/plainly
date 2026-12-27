import { box, mark } from "../figure-frames";

// A guess, its loss, and the way back to the model.
export const small = <><rect x="4" y="16" width="14" height="14" rx="2" /><rect x="30" y="16" width="14" height="14" rx="2" className={mark} /><path d="M18 23h12M37 30v8H11v-8" /></>;

export const large = <><rect x="30" y="40" width="90" height="50" rx="3" /><rect x="210" y="40" width="90" height="50" rx="3" strokeWidth="2" className={box} /><path d="M120 65h90M255 90v45H75V90" /></>;
