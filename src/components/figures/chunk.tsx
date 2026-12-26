import { box, dots, line, mark, soft } from "../figure-frames";

export const small = <><rect x="9" y="5" width="30" height="10" rx="1.5" /><rect x="9" y="19" width="30" height="10" rx="1.5" className={mark} /><rect x="9" y="33" width="30" height="10" rx="1.5" /></>;

// One page, cut into three pieces. The marked lines stay together.
export const large = (
  <>
    <rect x="12" y="8" width="104" height="168" rx="3" />
    <path d="M24 22h80M24 35h72M24 48h80M24 61h54M24 126h80M24 139h68M24 152h80M24 165h50" {...soft} />
    <path d="M24 74h80M24 87h76M24 100h80M24 113h40" strokeWidth="3" className={line} />
    <path d="M124 12h8v50h-8M124 66h8v52h-8M124 122h8v50h-8" {...soft} />
    <path d="M136 37C168 37 168 30 196 30M136 92h60M136 147c32 0 32 7 60 7" {...dots} />
    <rect x="200" y="8" width="112" height="44" rx="3" /><path d="M212 21h88M212 30h80M212 39h52" {...soft} />
    <rect x="200" y="70" width="112" height="44" rx="3" strokeWidth="2" className={box} /><path d="M212 83h88M212 92h70M212 101h88" strokeWidth="3" className={line} />
    <rect x="200" y="132" width="112" height="44" rx="3" /><path d="M212 145h88M212 154h80M212 163h52" {...soft} />
  </>
);
