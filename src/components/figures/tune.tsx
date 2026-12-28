import { box } from "../figure-frames";

// A large table that stays, and two thin ones next to it.
export const small = <><rect x="5" y="14" width="22" height="22" /><rect x="31" y="14" width="5" height="22" className={box} /><rect x="39" y="14" width="5" height="22" className={box} /></>;

export const large = (
  <>
    <rect x="40" y="30" width="132" height="132" />
    <path d="M40 63h132M40 96h132M40 129h132M73 30v132M106 30v132M139 30v132" opacity=".35" />
    <rect x="208" y="30" width="24" height="132" className={box} />
    <rect x="256" y="30" width="56" height="24" className={box} />
  </>
);
