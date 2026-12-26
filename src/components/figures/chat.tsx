import { box, dots, line, mark, soft } from "../figure-frames";

export const small = <><path d="M6 8h22v9H11l-5 4z" /><path d="M42 18H22v9h15l5 4z" /><path d="M6 32h36v10H11l-5 4z" className={mark} /><path d="M11 37h24" className="stroke-primary-ink" /></>;

// A map with links. The way to the closest point touches only a few of them, and a wall keeps the other part out.
// A chat at the left, and one question on the right that needs none of it.
export const large = (
  <>
    <path d="M12 18h112v30H26l-14 12z" /><path d="M140 70H48v30h78l14 12z" /><path d="M12 122h90v30H26l-14 12z" />
    <path d="M24 33h78M60 85h66M24 137h58" {...soft} />
    <path d="M128 33C176 33 156 92 190 92M144 85C164 85 168 92 190 92M106 137C160 137 154 92 190 92" {...dots} />
    <path d="M196 62h122v60h-108l-14 14z" strokeWidth="2" className={box} />
    <path d="M210 82h92M210 102h70" strokeWidth="3" className={line} />
  </>
);
