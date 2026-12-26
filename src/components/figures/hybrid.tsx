import { box, line, mark, soft } from "../figure-frames";

export const small = <><path d="M7 12h12c8 0 6 12 14 12h8M7 36h12c8 0 6-12 14-12" /><circle cx="36" cy="24" r="3" className={mark} /></>;

// Two result lists. The page that stands in both comes first in the joined list.
export const large = (
  <>
    <rect x="12" y="8" width="112" height="76" rx="3" /><rect x="12" y="100" width="112" height="76" rx="3" />
    <path d="M22 22h8v8h-8zM22 62h8v8h-8zM22 114h8v8h-8zM22 134h8v8h-8z" />
    <path d="M38 26h74M38 66h60M38 118h66M38 138h74" {...soft} />
    <path d="M22 42h8v8h-8zM22 154h8v8h-8z" strokeWidth="2" className={box} />
    <path d="M38 46h70M38 158h70" strokeWidth="3" className={line} />
    <path d="M128 46C168 46 160 57 200 57M128 158C168 158 160 61 200 61" strokeDasharray="3 4" className={line} />
    <rect x="204" y="38" width="114" height="108" rx="3" />
    <rect x="204" y="38" width="114" height="42" rx="3" strokeWidth="2" className={box} />
    <path d="M215 54h10v10h-10z" className="fill-hero-mark stroke-hero-mark" /><path d="M234 59h72" strokeWidth="3" className={line} />
    <path d="M216 91h8v8h-8zM216 109h8v8h-8zM216 127h8v8h-8z" /><path d="M234 95h64M234 113h72M234 131h48" {...soft} />
  </>
);
