import { box, line, soft } from "../figure-frames";

// A request goes to the model, and a reply comes back.
export const small = <><rect x="4" y="14" width="12" height="20" rx="3" /><rect x="32" y="14" width="12" height="20" rx="3" /><path d="M19 19h10M26 16l3 3-3 3" /><path d="M29 30H19M22 27l-3 3 3 3" /></>;

// The request goes right as a set of fields, one of them marked, and the reply comes back with its own.
export const large = (
  <>
    <rect x="18" y="44" width="62" height="96" rx="4" />
    <rect x="250" y="44" width="62" height="96" rx="4" />
    <path d="M32 78h34M32 92h34M32 106h34" {...soft} />
    <path d="M266 92h30M281 77v30M270 81l22 22M292 81l-22 22" {...soft} />
    <path d="M86 58h152M230 52l8 6-8 6" />
    <path d="M244 126H92M100 120l-8 6 8 6" />
    <rect x="114" y="14" width="100" height="38" rx="3" />
    <rect x="122" y="21" width="62" height="9" rx="2" className={box} />
    <path d="M122 40h84" strokeWidth="3" className={line} />
    <rect x="114" y="132" width="100" height="42" rx="3" />
    <path d="M122 144h84M122 154h56" strokeWidth="3" className={line} />
    <rect x="122" y="160" width="44" height="9" rx="2" className={box} />
  </>
);
