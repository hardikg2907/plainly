import { box, dots, line, mark, soft } from "../figure-frames";

export const small = <><rect x="6" y="7" width="17" height="25" rx="2" /><path d="M10 14h9M10 25h6" /><path d="M10 19.5h9" className="stroke-primary-ink" /><path d="M19 19.5h9" strokeDasharray="2 3" /><rect x="28" y="12" width="14" height="15" rx="2" className={mark} /><path d="M31.5 19.5l2.5 2.5 4.5-5" className="stroke-primary-ink" /><path d="M6 41h36" /></>;

// An answer with three claims. Two of them lead back to a line on the page, and the third has no line.
export const large = (
  <>
    <rect x="12" y="14" width="112" height="156" rx="3" />
    <path d="M24 32h50" /><path d="M24 48h86M24 62h72M24 92h86M24 106h64M24 136h86M24 150h48" {...soft} />
    <path d="M24 77h80M24 121h70" strokeWidth="3" className={line} />
    <rect x="206" y="32" width="112" height="120" rx="3" />
    <rect x="206" y="32" width="112" height="40" rx="3" strokeWidth="2" className={box} /><rect x="206" y="72" width="112" height="40" strokeWidth="2" className={box} />
    <path d="M218 52h58M218 92h50" /><path d="M218 132h64" {...dots} />
    <path d="M292 52l5 5 9-11M292 92l5 5 9-11" strokeWidth="2.4" className={line} />
    <path d="M294 126l11 11M305 126l-11 11" />
    <path d="M202 52C160 52 160 77 110 77M202 92C160 92 160 121 100 121" strokeDasharray="3 4" className={line} />
    <path d="M202 132h-34" {...dots} />
  </>
);
