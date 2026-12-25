import type { ReactNode } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { wordOf } from "@/content/words";
import { type Part, parse } from "@/lib/markup";

/** The signs right after a word, such as a comma. A word is a button, so without help the line can break before them. */
const signsAt = (p?: Part) => (p?.t === "text" ? /^[^\s\w]+/.exec(p.v)?.[0] : undefined) ?? "";

function render(parts: Part[], words: boolean): ReactNode {
  const isTerm = (p?: Part) => words && p?.t === "word" && wordOf(p.id) !== undefined;
  return parts.map((p, i) => {
    if (p.t === "text") return isTerm(parts[i - 1]) ? p.v.slice(signsAt(p).length) : p.v;
    if (p.t === "bold") return <strong key={i} className="font-semibold">{render(p.parts, words)}</strong>;
    if (p.t === "code") return <code key={i} className="rounded bg-muted px-1 py-px font-mono text-[0.85em]">{p.v}</code>;
    const word = words ? wordOf(p.id) : undefined;
    if (!word) return p.v;
    const term = <Term key={i} name={word.name} meaning={word.text}>{p.v}</Term>, signs = signsAt(parts[i + 1]);
    return signs ? <span key={i} className="whitespace-nowrap">{term}{signs}</span> : term;
  });
}

function Term({ name, meaning, children }: { name: string; meaning: string; children: ReactNode }) {
  return (
    <Popover>
      <PopoverTrigger className="cursor-help rounded-sm whitespace-normal text-foreground underline decoration-primary-ink decoration-dotted decoration-2 underline-offset-[5px] hover:bg-primary-soft data-[state=open]:bg-primary-soft">{children}</PopoverTrigger>
      {/* Below the word, so it never covers the title. It may cover the bottom bar, because it closes with one press. */}
      <PopoverContent aria-label={name} side="bottom" align="start" sideOffset={8} collisionPadding={{ top: 0, bottom: 8, left: 12, right: 12 }} className="w-80 max-w-[calc(100vw-24px)]">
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
