import { Fragment, type ReactNode, useState } from "react";
import { useLazyPopover } from "@/components/lazy-popover";
import { type Part, parse } from "@/lib/markup";

/** The meanings of all words arrive once the page is quiet, so no page starts slower when the list grows. */
let words: typeof import("@/content/words") | undefined;
export const loadWords = () => import("@/content/words").then((m) => { words = m; });
const MEANINGS = { load: loadWords, here: () => words !== undefined };

/** The signs right after a word, such as a comma. A word is a button, so without help the line can break before them. */
const signsAt = (p?: Part) => (p?.t === "text" ? /^[^\s\w]+/.exec(p.v)?.[0] : undefined) ?? "";

/** A browser breaks a line after the hyphen of a code such as E-781, or of a name such as Qwen3-0.6B. */
export const whole = (text: string): ReactNode => /[A-Z]\w*-\d/.test(text) ? text.split(/([A-Z]\w*-\d+(?:\.\d+)?B?)/).map((s, i) => (i % 2 ? <span key={i} className="whitespace-nowrap">{s}</span> : s)) : text;

/** A short formula stays on one line: 3 × 2.2 ÷ (3 + 1.2). A long one can still break at an outer + or =. */
export const unbroken = (text: string) => text
  .replace(/\([^()\n]{1,18}\)/g, (s) => (/[-+−×÷]/.test(s) ? s.replaceAll(" ", NBSP) : s))
  .replace(/(?<=\d%?\)?) ([×÷]) (?=[\d(√])/g, `${NBSP}$1${NBSP}`)
  // A sign keeps the words on both sides, so a formula in words does not break at it.
  .replace(/(?<=\S) ×\u0020(?=\S)/g, `${NBSP}×${NBSP}`)
  .replace(/(?<=\w) = (?=\w\b)/g, `${NBSP}=${NBSP}`)
  .replace(/\) · (?=[A-Z]\b)/g, `)${NBSP}·${NBSP}`)
  // A vector, and a short sum written out, are read as one thing.
  .replace(/\[[-−\d., ]{1,30}\]/g, (s) => s.replaceAll(" ", NBSP))
  .replace(/\d[\d.,%×]*(?:[ \u00a0][+−×÷=][ \u00a0]\d[\d.,%×]*)+/g, (s) => (s.length <= 34 ? s.replaceAll(" ", NBSP) : s));
const NBSP = "\u00a0";

function render(parts: Part[], marked: boolean): ReactNode {
  const isTerm = (p?: Part) => marked && p?.t === "word";
  return parts.map((p, i) => {
    if (p.t === "text") return isTerm(parts[i - 1]) ? <Fragment key={i}>{whole(unbroken(p.v.slice(signsAt(p).length)))}</Fragment> : <Fragment key={i}>{whole(unbroken(p.v))}</Fragment>;
    if (p.t === "bold") return <strong key={i} className="font-semibold">{render(p.parts, marked)}</strong>;
    if (p.t === "code") return <code key={i} className="rounded bg-muted box-decoration-clone px-1 py-px font-mono wrap-anywhere text-[0.85em] min-[900px]:text-[max(0.85em,13px)]">{whole(p.v)}</code>;
    if (!marked) return p.v;
    const term = <Term key={i} id={p.id}>{p.v}</Term>, signs = signsAt(parts[i + 1]);
    return signs ? <span key={i} className="whitespace-nowrap">{term}{signs}</span> : term;
  });
}

/** On a phone, and under a wide picture, the text of a step stands at the bottom, and its last line has no room below. Then the meaning opens above the text, so it does not cover the title, and over its word, so it is clear what it belongs to. */
function aboveText(word: HTMLElement) {
  const panel = word.closest(".lesson-story .lesson-text");
  if (!panel || innerHeight - word.getBoundingClientRect().bottom >= 200 || panel.getBoundingClientRect().top <= 200) return null;
  return { getBoundingClientRect: () => { const { left, width } = word.getBoundingClientRect(), { top, height } = panel.getBoundingClientRect(); return new DOMRect(left, top, width, height); } };
}

function Term({ id, children }: { id: string; children: ReactNode }) {
  const [above, setAbove] = useState<ReturnType<typeof aboveText>>(null);
  const popover = useLazyPopover((word) => setAbove(aboveText(word)), MEANINGS);
  const word = words?.wordOf(id);
  return (
    <>
      <button {...popover.trigger} className="relative cursor-help rounded-sm before:absolute before:inset-x-0 before:-inset-y-0.5 whitespace-normal text-foreground underline decoration-primary-ink decoration-dotted decoration-2 underline-offset-[0.3125rem] hover:bg-primary-soft data-[state=open]:bg-primary-soft">{children}</button>
      {/* It may cover the bottom bar, because it closes with one press. */}
      {popover.panel({
        anchor: above, "aria-label": word?.name, side: above ? "top" : "bottom", align: "start", sideOffset: 8, collisionPadding: { top: 0, bottom: 8, left: 12, right: 12 }, className: "w-80 max-w-[calc(100vw-1.5rem)]",
        children: <><p className="type-row mb-1">{word?.name}</p><p className="type-body">{word?.text}</p></>,
      })}
    </>
  );
}

/** Set `words={false}` inside a button or a label, where a second control is not allowed. */
export function RichText({ text, words = true }: { text: string; words?: boolean }) {
  return <>{render(parse(text), words)}</>;
}
