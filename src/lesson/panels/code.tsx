import type { Panel } from "@/content/types";
import { cn } from "@/lib/utils";
import { Label } from "./parts";

/** Colours only comments and strings, which is enough for short examples. */
const colour = (line: string) =>
  line.split(/(--.*$|#.*$|"[^"]*"|'[^']*')/).map((part, i) =>
    i % 2 ? <span key={i} className={/^["']/.test(part) ? "text-good" : "text-muted-foreground"}>{part}</span> : part,
  );

export default function Code({ text, mark = [], note }: Extract<Panel, { p: "code" }>) {
  return (
    <>
      <pre tabIndex={0} aria-label="Code example" className="overflow-x-auto rounded-[10px] border bg-card py-3 font-mono text-[14px] leading-7">
        <code>
          {text.split("\n").map((line, i) => (
            <span key={i} className={cn("block border-l-[3px] px-4", mark.includes(i) ? "border-foreground bg-muted font-semibold" : "border-transparent")}>
              {line ? colour(line) : " "}
            </span>
          ))}
        </code>
      </pre>
      {note ? <Label className="mt-2">{note}</Label> : null}
    </>
  );
}
