import { box, dots, line, mark, soft } from "../figure-frames";

export const small = <><rect x="7" y="7" width="20" height="26" rx="2" /><path d="M12 14h10M12 20h10M12 26h6" /><path d="M27 20h6v14" /><rect x="26" y="34" width="15" height="8" rx="2" className={mark} /></>;

// The help pages. The right one goes to the model together with the question, and the answer uses it.
export const large = (
  <>
    <path d="M28 26V11a3 3 0 0 1 3-3h78a3 3 0 0 1 3 3v114a3 3 0 0 1-3 3h-5" opacity="0.5" />
    <path d="M20 44V29a3 3 0 0 1 3-3h78a3 3 0 0 1 3 3v114a3 3 0 0 1-3 3h-5" {...soft} />
    <rect x="12" y="44" width="84" height="132" rx="3" />
    <path d="M22 58h40" /><path d="M22 72h64M22 85h56M22 124h64M22 137h50M22 150h64M22 163h36" {...soft} />
    <path d="M22 98h64M22 111h52" strokeWidth="3" className={line} />
    <path d="M116 104h32M184 46v28M220 104h20" {...dots} />
    <path d="M155 8h58a3 3 0 0 1 3 3v24a3 3 0 0 1-3 3h-24l-5 6-5-6h-24a3 3 0 0 1-3-3V11a3 3 0 0 1 3-3z" />
    <path d="M162 18h44M162 28h28" {...soft} />
    <rect x="156" y="78" width="56" height="52" rx="3" /><rect x="171" y="91" width="26" height="26" rx="2" />
    <path d="M168 78v-5M184 78v-5M200 78v-5M168 130v5M184 130v5M200 130v5M156 91h-5M156 104h-5M156 117h-5M212 91h5M212 104h5M212 117h5" {...soft} />
    <rect x="244" y="72" width="74" height="64" rx="3" strokeWidth="2" className={box} />
    <path d="M255 87h52M255 98h44" strokeWidth="3" className={line} /><path d="M255 112h52M255 123h28" {...soft} />
  </>
);
