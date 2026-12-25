import { type ReactNode, useRef, useState } from "react";
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { wordOf } from "@/content/words";
import { type Part, parse } from "@/lib/markup";

/** The signs right after a word, such as a comma. A word is a button, so without help the line can break before them. */
const signsAt = (p?: Part) => (p?.t === "text" ? /^[^\s\w]+/.exec(p.v)?.[0] : undefined) ?? "";

function render(parts: Part[], words: boolean): ReactNode {
  const isTerm = (p?: Part) => words && p?.t === "word" && wordOf(p.id) !== undefined;
  return parts.map((p, i) => {
    if (p.t === "text") return isTerm(parts[i - 1]) ? p.v.slice(signsAt(p).length) : p.v;
    if (p.t === "bold") return <strong key={i} className="font-semibold">{render(p.parts, words)}</strong>;
    if (p.t === "code") return <code key={i} className="rounded bg-muted px-1 py-px font-mono text-[0.85em] min-[900px]:text-[max(0.85em,13px)]">{p.v}</code>;
    const word = words ? wordOf(p.id) : undefined;
    if (!word) return p.v;
    const term = <Term key={i} name={word.name} meaning={word.text}>{p.v}</Term>, signs = signsAt(parts[i + 1]);
    return signs ? <span key={i} className="whitespace-nowrap">{term}{signs}</span> : term;
  });
}

/** On a phone the text of a step stands at the bottom, and its last line has no room below. Then the meaning opens above the text, so it does not cover the title. */
function panelFor(word: HTMLElement) {
  const panel = word.closest(".lesson-story .lesson-text");
  return panel && innerHeight - word.getBoundingClientRect().bottom < 200 && panel.getBoundingClientRect().top > 200 ? panel : null;
}

function Term({ name, meaning, children }: { name: string; meaning: string; children: ReactNode }) {
  const word = useRef<HTMLButtonElement>(null);
  const [panel, setPanel] = useState<Element | null>(null);
  return (
    <Popover onOpenChange={(open) => { if (open) setPanel(panelFor(word.current!)); }}>
      {panel ? <PopoverAnchor virtualRef={{ current: panel }} /> : null}
      <PopoverTrigger ref={word} className="relative cursor-help rounded-sm before:absolute before:inset-x-0 before:-inset-y-0.5 whitespace-normal text-foreground underline decoration-primary-ink decoration-dotted decoration-2 underline-offset-[0.3125rem] hover:bg-primary-soft data-[state=open]:bg-primary-soft">{children}</PopoverTrigger>
      {/* It may cover the bottom bar, because it closes with one press. */}
      <PopoverContent aria-label={name} side={panel ? "top" : "bottom"} align="start" alignOffset={panel ? 12 : 0} sideOffset={8} collisionPadding={{ top: 0, bottom: 8, left: 12, right: 12 }} className="w-80 max-w-[calc(100vw-1.5rem)]">
        <p className="type-row mb-1">{name}</p>
        <p className="type-body">{meaning}</p>
      </PopoverContent>
    </Popover>
  );
}

/** Set `words={false}` inside a button or a label, where a second control is not allowed. */
export function RichText({ text, words = true }: { text: string; words?: boolean }) {
  return <>{render(parse(text), words)}</>;
}
