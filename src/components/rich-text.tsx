import type { ReactNode } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { wordOf } from "@/content/words";
import { type Part, parse } from "@/lib/markup";

function render(parts: Part[], words: boolean): ReactNode {
  return parts.map((p, i) => {
    if (p.t === "text") return p.v;
    if (p.t === "bold") return <strong key={i} className="font-semibold">{render(p.parts, words)}</strong>;
    if (p.t === "code") return <code key={i} className="rounded bg-muted px-1 py-px font-mono text-[0.85em]">{p.v}</code>;
    const word = words ? wordOf(p.id) : undefined;
    return word ? <Term key={i} name={word.name} meaning={word.text}>{p.v}</Term> : p.v;
  });
}

function Term({ name, meaning, children }: { name: string; meaning: string; children: ReactNode }) {
  return (
    <Popover>
      <PopoverTrigger className="cursor-help rounded-sm underline decoration-dotted decoration-[1.5px] underline-offset-4 hover:bg-accent">{children}</PopoverTrigger>
      <PopoverContent aria-label={name} side="top" className="w-80 max-w-[calc(100vw-2rem)] font-sans">
        <p className="mb-1 text-[15px] font-semibold">{name}</p>
        <p className="font-serif text-[17px] leading-relaxed">{meaning}</p>
      </PopoverContent>
    </Popover>
  );
}

/** Set `words={false}` inside a button or a label, where a second control is not allowed. */
export function RichText({ text, words = true }: { text: string; words?: boolean }) {
  return <>{render(parse(text), words)}</>;
}
