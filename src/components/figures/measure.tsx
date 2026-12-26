import { line, mark, soft } from "../figure-frames";

export const small = <><path d="M8 6v34h34" /><path d="M12 33l8-7 7 3 12-15" /><circle cx="39" cy="14" r="2.8" className={mark} /></>;

// The same test after each change. The marked part is what the last change brought.
export const large = (
  <>
    <path d="M24 8v152h294" />
    <path d="M24 122h294M24 84h294M24 46h294" strokeDasharray="1 5" opacity="0.6" />
    <path d="M20 122h4M20 84h4M20 46h4M48 160v4M98 160v4M148 160v4M198 160v4M248 160v4M298 160v4" />
    <path d="M48 134L98 122 148 126 198 104" />
    <path d="M198 104L248 66 298 34V160H198z" stroke="none" className="fill-hero-mark/18" />
    <path d="M198 104L248 66 298 34" strokeWidth="3" className={line} />
    <path d="M198 14v146" strokeDasharray="3 4" opacity="0.8" />
    <g className="fill-hero"><circle cx="48" cy="134" r="4.5" /><circle cx="98" cy="122" r="4.5" /><circle cx="148" cy="126" r="4.5" /><circle cx="198" cy="104" r="4.5" /></g>
    <circle cx="248" cy="66" r="4.5" className="fill-hero stroke-hero-mark" strokeWidth="2" /><circle cx="298" cy="34" r="6" className="fill-hero-mark stroke-hero-mark" />
    <path d="M48 174h16M98 174h16M148 174h16M198 174h16M248 174h16" transform="translate(-8 0)" {...soft} /><path d="M290 174h16" strokeWidth="3" className={line} />
  </>
);
