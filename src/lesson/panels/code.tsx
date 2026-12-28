import type { Panel } from "@/content/types";
import { cn } from "@/lib/utils";
import { Closed } from "../what-you-have";
import Copy from "./copy";
import { Label } from "./parts";

/** Colours only comments and strings, which is enough for short examples. */
const colour = (line: string) =>
  line.split(/(--.*$|#.*$|"[^"]*"|'[^']*')/).map((part, i) =>
    i % 2 ? <span key={i} className={/^["']/.test(part) ? "text-good" : "text-muted-foreground"}>{part}</span> : part,
  );

/** The words of Python itself get a colour too, so that a reader without Python can tell them from the names. */
export const python = (line: string) =>
  line.split(/(#.*$|"[^"]*"|'[^']*'|\b(?:def|for|in|if|else|return|from|import|while|not|and|or|lambda|None|True|False)\b)/).map((part, i) =>
    i % 2 ? <span key={i} className={/^["']/.test(part) ? "text-good" : part[0] === "#" ? "text-muted-foreground" : "text-primary-ink"}>{part}</span> : part,
  );

/** `paint` gives the colours of another language. `wrap` is for prose, such as a prompt. A text with a `copy` name is too long for a screen, so it opens on a press. */
export default function Code({ text, mark = [], note, wrap, copy, parts, paint = colour }: Extract<Panel, { p: "code" }> & { paint?: typeof colour }) {
  const shown = (
    <pre tabIndex={0} aria-label="Code example" className={cn("overflow-x-auto rounded-lg border bg-card py-3 font-mono text-sm leading-7", wrap && "whitespace-pre-wrap", copy && "overflow-y-auto [[open]_&]:max-h-[55dvh] max-[767px]:[[open]_&]:max-h-[30dvh]")}>
      <code>
        {text.split("\n").map((line, i) => (
          <span key={i} className={cn("block border-l-[0.1875rem] px-4", mark.includes(i) ? "border-foreground bg-muted font-semibold" : "border-transparent")}>
            {line ? (wrap ? line : paint(line)) : " "}
          </span>
        ))}
      </code>
    </pre>
  );
  return (
    <>
      {parts ? (
        <ol className="mb-3 flex max-w-md flex-col gap-1">
          {[...parts.fixed, parts.last].map((part, i) => <li key={part} className={cn("rounded border px-3 py-0.5 text-sm min-[900px]:text-lg", i === parts.fixed.length ? "border-dashed border-foreground font-semibold" : "bg-card")}>{part}</li>)}
        </ol>
      ) : null}
      {copy ? <><Copy text={text} name={copy} /><Closed title={`Read ${copy}`} quiet>{shown}</Closed></> : shown}
      {note ? <Label className="mt-2">{note}</Label> : null}
    </>
  );
}
