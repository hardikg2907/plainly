import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** The marked part of a small drawing. Everything else is drawn in the text colour. */
const mark = "fill-figure-soft stroke-primary-ink";

/** One drawing for each lesson, on a grid of 48 by 48. The key is the id of the lesson. */
const SMALL: Record<string, ReactNode> = {
  model: <><path d="M6 38h36" /><rect x="8" y="12" width="7" height="26" className={mark} /><rect x="19" y="24" width="7" height="14" /><rect x="30" y="31" width="7" height="7" /></>,
  rag: <><rect x="7" y="7" width="20" height="26" rx="2" /><path d="M12 14h10M12 20h10M12 26h6" /><path d="M27 20h6v14" /><rect x="26" y="34" width="15" height="8" rx="2" className={mark} /></>,
  embed: <><path d="M8 6v34h34" /><circle cx="17" cy="15" r="2.6" className={mark} /><circle cx="23" cy="20" r="2.6" className={mark} /><circle cx="16" cy="23" r="2.6" className={mark} /><circle cx="34" cy="31" r="2.6" /><circle cx="37" cy="14" r="2.6" /></>,
  docs: <><rect x="6" y="6" width="22" height="30" rx="2" /><path d="M10 13h5M10 19h5M10 25h5M20 13h4M20 19h4M20 25h4" /><path d="M24 40h8" /><rect x="29" y="27" width="14" height="15" rx="2" className={mark} /><path d="M33 33h6M33 37h4" className="stroke-primary-ink" /></>,
  chunk: <><rect x="9" y="5" width="30" height="10" rx="1.5" /><rect x="9" y="19" width="30" height="10" rx="1.5" className={mark} /><rect x="9" y="33" width="30" height="10" rx="1.5" /></>,
  hybrid: <><path d="M7 12h12c8 0 6 12 14 12h8M7 36h12c8 0 6-12 14-12" /><circle cx="36" cy="24" r="3" className={mark} /></>,
  measure: <><path d="M8 6v34h34" /><path d="M12 33l8-7 7 3 12-15" /><circle cx="39" cy="14" r="2.8" className={mark} /></>,
  grounded: <><rect x="6" y="7" width="17" height="25" rx="2" /><path d="M10 14h9M10 25h6" /><path d="M10 19.5h9" className="stroke-primary-ink" /><path d="M19 19.5h9" strokeDasharray="2 3" /><rect x="28" y="12" width="14" height="15" rx="2" className={mark} /><path d="M31.5 19.5l2.5 2.5 4.5-5" className="stroke-primary-ink" /><path d="M6 41h36" /></>,
  chat: <><path d="M6 8h22v9H11l-5 4z" /><path d="M42 18H22v9h15l5 4z" /><path d="M6 32h36v10H11l-5 4z" className={mark} /><path d="M11 37h24" className="stroke-primary-ink" /></>,
  scale: <><path d="M10 12l12 8 14 6M10 12l2 17 13 11 11-14M22 20L12 29M22 20l3 20M22 20L38 9l-2 17" /><g className="fill-background"><circle cx="12" cy="29" r="2.4" /><circle cx="25" cy="40" r="2.4" /><circle cx="38" cy="9" r="2.4" /></g><path d="M10 12l12 8 14 6" className="stroke-primary-ink" strokeWidth="2.6" /><circle cx="10" cy="12" r="2.6" className={mark} /><circle cx="22" cy="20" r="2.6" className={mark} /><circle cx="36" cy="26" r="3.4" className={mark} /></>,
};

/** The small drawing of a lesson, for lists. The title stands next to it, so it needs no name of its own. */
export function Figure({ lesson, className }: { lesson: string; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round" className={cn("size-11 shrink-0", className)}>
      {SMALL[lesson] ?? null}
    </svg>
  );
}

const line = "stroke-hero-mark";
const box = "fill-hero-mark/18 stroke-hero-mark";
const soft = { opacity: 0.7 };
const dots = { strokeDasharray: "3 4", opacity: 0.8 };

/** The same ideas with more detail, 330 by 184, for the dark panel of the next step. Thin lines, and one marked part. */
const LARGE: Record<string, ReactNode> = {
  // A text with one open place, and the likely words for it. The tallest bar is taken.
  model: (
    <>
      <rect x="12" y="34" width="132" height="116" rx="3" />
      <path d="M24 52h28M60 52h36M104 52h28M24 70h40M72 70h20M100 70h30M24 88h22M54 88h34M96 88h36M24 106h30M62 106h14" {...soft} />
      <rect x="85" y="97" width="47" height="18" rx="2" strokeWidth="2" className={box} />
      <path d="M24 124h44M76 124h26M24 138h30" strokeDasharray="2 4" opacity="0.45" />
      <path d="M148 106C172 106 158 60 184 60" {...dots} />
      <path d="M176 20h142M176 56h142M176 92h142M176 128h142" strokeDasharray="1 5" opacity="0.6" />
      <path d="M176 164h142" />
      <rect x="188" y="26" width="24" height="138" strokeWidth="2" className={box} />
      <rect x="221" y="88" width="24" height="76" /><rect x="254" y="122" width="24" height="42" /><rect x="287" y="146" width="24" height="18" />
      <path d="M188 174h24" strokeWidth="3" className={line} />
      <path d="M221 174h24M254 174h18M287 174h22" {...soft} />
    </>
  ),
  // The help pages. The right one goes to the model together with the question, and the answer uses it.
  rag: (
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
  ),
  // A map of texts. The question stands between the texts that mean nearly the same.
  embed: (
    <>
      <path d="M24 8v152h294" />
      <path d="M24 122h294M24 84h294M24 46h294M83 8v152M142 8v152M201 8v152M260 8v152" strokeDasharray="1 5" opacity="0.6" />
      <path d="M20 122h4M20 84h4M20 46h4M83 160v4M142 160v4M201 160v4M260 160v4" />
      <circle cx="108" cy="62" r="42" strokeWidth="2" className={box} />
      <path d="M108 62L84 48M108 62L128 42M108 62L98 88M108 62L134 74" strokeDasharray="3 4" className={line} />
      <g className="fill-hero-mark stroke-hero-mark"><circle cx="84" cy="48" r="4.5" /><circle cx="128" cy="42" r="4.5" /><circle cx="98" cy="88" r="4.5" /><circle cx="134" cy="74" r="4.5" /></g>
      <circle cx="108" cy="62" r="6" strokeWidth="2" className="fill-hero stroke-hero-foreground" />
      <circle cx="238" cy="38" r="4.5" /><circle cx="262" cy="28" r="4.5" /><circle cx="272" cy="54" r="4.5" /><circle cx="248" cy="62" r="4.5" /><circle cx="292" cy="38" r="4.5" />
      <circle cx="206" cy="122" r="4.5" /><circle cx="230" cy="136" r="4.5" /><circle cx="236" cy="112" r="4.5" /><circle cx="188" cy="140" r="4.5" /><circle cx="52" cy="142" r="4.5" /><circle cx="66" cy="126" r="4.5" /><circle cx="298" cy="128" r="4.5" />
    </>
  ),
  // A page with two columns and a table. The text comes out in reading order, each row with its names.
  docs: (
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
  ),
  // One page, cut into three pieces. The marked lines stay together.
  chunk: (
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
  ),
  // Two result lists. The page that stands in both comes first in the joined list.
  hybrid: (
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
  ),
  // The same test after each change. The marked part is what the last change brought.
  measure: (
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
  ),
  // An answer with three claims. Two of them lead back to a line on the page, and the third has no line.
  grounded: (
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
  ),
  // A map with links. The way to the closest point touches only a few of them, and a wall keeps the other part out.
  // A chat at the left, and one question on the right that needs none of it.
  chat: (
    <>
      <path d="M12 18h112v30H26l-14 12z" /><path d="M140 70H48v30h78l14 12z" /><path d="M12 122h90v30H26l-14 12z" />
      <path d="M24 33h78M60 85h66M24 137h58" {...soft} />
      <path d="M128 33C176 33 156 92 190 92M144 85C164 85 168 92 190 92M106 137C160 137 154 92 190 92" {...dots} />
      <path d="M196 62h122v60h-108l-14 14z" strokeWidth="2" className={box} />
      <path d="M210 82h92M210 102h70" strokeWidth="3" className={line} />
    </>
  ),
  scale: (
    <>
      <path d="M24 30L70 52 58 104 24 136M70 52L112 26 160 40M58 104L104 88 112 26M58 104L96 146 24 136M96 146L148 126 104 88 160 40M148 126L196 146M160 40L204 78 148 126M196 146L204 78" {...soft} />
      <g className="fill-hero"><circle cx="58" cy="104" r="4.5" /><circle cx="24" cy="136" r="4.5" /><circle cx="112" cy="26" r="4.5" /><circle cx="160" cy="40" r="4.5" /><circle cx="96" cy="146" r="4.5" /><circle cx="196" cy="146" r="4.5" /></g>
      <path d="M24 30L70 52 104 88 148 126" strokeWidth="3" className={line} />
      <g className="fill-hero-mark stroke-hero-mark"><circle cx="24" cy="30" r="5" /><circle cx="70" cy="52" r="5" /><circle cx="104" cy="88" r="5" /></g>
      <circle cx="148" cy="126" r="13" strokeWidth="2" className={box} /><circle cx="148" cy="126" r="5" className="fill-hero-mark stroke-hero-mark" />
      <path d="M232 8v168" strokeDasharray="5 5" />
      <path d="M262 34L304 58 276 102 310 142 262 156 276 102" strokeDasharray="1 5" opacity="0.8" />
      <g opacity="0.55"><circle cx="262" cy="34" r="4.5" /><circle cx="304" cy="58" r="4.5" /><circle cx="276" cy="102" r="4.5" /><circle cx="310" cy="142" r="4.5" /><circle cx="262" cy="156" r="4.5" /></g>
    </>
  ),
};

/** The large drawing of a lesson, on the panel of the next step. */
export function LargeFigure({ lesson, className }: { lesson: string; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 330 184" fill="none" strokeWidth="1.4" className={cn("h-46 w-82.5 shrink-0 stroke-hero-line", className)}>
      {LARGE[lesson] ?? null}
    </svg>
  );
}
