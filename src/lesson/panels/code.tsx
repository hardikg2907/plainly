import type { Panel } from "@/content/types";
import { cn } from "@/lib/utils";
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

/** `paint` gives the colours of another language. */
export default function Code({ text, mark = [], note, paint = colour }: Extract<Panel, { p: "code" }> & { paint?: typeof colour }) {
  return (
    <>
      <pre tabIndex={0} aria-label="Code example" className="overflow-x-auto rounded-lg border bg-card py-3 font-mono text-sm leading-7">
        <code>
          {text.split("\n").map((line, i) => (
            <span key={i} className={cn("block border-l-[0.1875rem] px-4", mark.includes(i) ? "border-foreground bg-muted font-semibold" : "border-transparent")}>
              {line ? paint(line) : " "}
            </span>
          ))}
        </code>
      </pre>
      {note ? <Label className="mt-2">{note}</Label> : null}
    </>
  );
}
