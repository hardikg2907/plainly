import { box, dots, line, mark, soft } from "../figure-frames";

// Tokens go into the layers, and one of them is new.
export const small = <><rect x="4" y="8" width="9" height="9" rx="2" /><rect x="4" y="20" width="9" height="9" rx="2" /><rect x="4" y="32" width="9" height="9" rx="2" className={mark} /><path d="M17 24h6M20 21l3 3-3 3" /><rect x="27" y="8" width="17" height="33" rx="3" /><path d="M31 16h9M31 24.5h9M31 33h9" /></>;

// A new token goes through the layers, and the keys and values of the earlier ones come from the store.
export const large = (
  <>
    <rect x="18" y="30" width="38" height="24" rx="3" strokeWidth="2" className={box} />
    <path d="M27 42h20" strokeWidth="3" className={line} />
    <path d="M60 42h26M80 37l6 5-6 5" />
    <rect x="92" y="14" width="96" height="76" rx="4" />
    <path d="M104 32h72M104 52h72M104 72h72" {...soft} />
    <path d="M192 52h26M212 47l6 5-6 5" />
    <rect x="224" y="40" width="38" height="24" rx="3" />
    <path d="M140 108V94M135 100l5-6 5 6" {...dots} />
    <rect x="92" y="112" width="220" height="58" rx="4" />
    <path d="M104 126h196M104 141h196M104 156h196" {...dots} />
    <rect x="112" y="121" width="54" height="10" rx="2" /><rect x="178" y="121" width="54" height="10" rx="2" />
    <rect x="112" y="136" width="54" height="10" rx="2" /><rect x="178" y="136" width="54" height="10" rx="2" />
    <rect x="112" y="151" width="54" height="10" rx="2" className={box} /><rect x="178" y="151" width="54" height="10" rx="2" className={box} />
  </>
);
