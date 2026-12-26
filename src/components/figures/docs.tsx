import { box, dots, line, mark, soft } from "../figure-frames";

export const small = <><rect x="6" y="6" width="22" height="30" rx="2" /><path d="M10 13h5M10 19h5M10 25h5M20 13h4M20 19h4M20 25h4" /><path d="M24 40h8" /><rect x="29" y="27" width="14" height="15" rx="2" className={mark} /><path d="M33 33h6M33 37h4" className="stroke-primary-ink" /></>;

// A page with two columns and a table. The text comes out in reading order, each row with its names.
export const large = (
  <>
    <rect x="12" y="8" width="112" height="168" rx="3" />
    <path d="M24 24h38M24 36h34M24 48h38M24 60h28M74 24h38M74 36h30M74 48h38M74 60h34" {...soft} />
    <path d="M43 24v44l50-44v44" className={line} strokeDasharray="3 4" />
    <path d="M24 92h88M24 112h88M24 132h88M24 152h88M24 92v60M53 92v60M83 92v60M112 92v60" />
    <rect x="24" y="132" width="88" height="20" strokeWidth="2" className={box} />
    <path d="M132 92h48M168 84l12 8-12 8" {...dots} />
    <rect x="190" y="8" width="128" height="168" rx="3" />
    <path d="M202 26h104M202 39h92M202 52h104M202 65h70M202 88h104M202 101h82" {...soft} />
    <rect x="198" y="118" width="112" height="44" rx="2" strokeWidth="2" className={box} />
    <path d="M208 132h30M252 132h20M208 148h42M264 148h16" strokeWidth="3" className={line} />
    <path d="M242 132h4M254 148h4" {...soft} />
  </>
);
