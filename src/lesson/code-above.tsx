import { type CSSProperties, type ReactNode, useLayoutEffect } from "react";
import type { BuildPart } from "@/content/types";
import { cn } from "@/lib/utils";

/** A line of code. When it is too long, it goes on under itself with a deeper indent, so no code is hidden at the side. */
export const Line = ({ text, className, children }: { text: string; className?: string; children: ReactNode }) => (
  <span className={cn("block pl-(--deep) -indent-(--deep) wrap-anywhere whitespace-pre-wrap", className)} style={{ "--deep": `${text.search(/\S|$/) + 2}ch` } as CSSProperties}>{children}</span>
);

export const CodeLabel = ({ children, now }: { children: ReactNode; now?: boolean }) => (
  <p className={cn("type-small px-4 pt-2.5 font-semibold max-[599px]:px-3", now ? "text-foreground" : "text-muted-foreground")}>{children}</p>
);

/** Code that the reader does not change. The texts in `fills` are their own answers, and they stand out a little. */
function Quiet({ label, code, fills = [] }: { label: string; code: string; fills?: string[] }) {
  let gap = -1;
  return (
    <section aria-label={label}>
      <CodeLabel>{label}</CodeLabel>
      <pre className="px-4 pt-1 pb-2.5 font-mono text-sm leading-6 text-muted-foreground max-[599px]:px-3">
        <code>
          {code.trimEnd().split("\n").map((line, i) => (
            <Line key={i} text={line} className="min-h-6">
              {line.split("___").map((piece, k) => { if (k) gap += 1; return <span key={k}>{k ? <b className="font-semibold text-foreground">{fills[gap]}</b> : null}{piece}</span>; })}
            </Line>
          ))}
        </code>
      </pre>
    </section>
  );
}

/** What stands above the code of the reader: the given code, and then the parts that are done. */
export function CodeAbove({ given, parts = [], fills = [] }: { given?: string; parts?: BuildPart[]; fills?: string[][] }) {
  // The page opens at the new code. The last lines above it still show, so the reader sees that there is more.
  useLayoutEffect(() => {
    const above = document.querySelector(".code-above"), page = above?.closest(".lesson-page");
    if (!above || !page) return;
    const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    page.scrollTop += above.getBoundingClientRect().bottom - page.getBoundingClientRect().top - (page.clientWidth < 900 ? 2 : 7) * rem;
  }, []);
  if (!given && !parts.length) return null;
  return (
    <div className="code-above divide-y">
      {given ? <Quiet label="Given: this code runs before yours" code={given} /> : null}
      {parts.map((p, i) => <Quiet key={p.title} label={`Part ${i + 1}: ${p.title}`} code={p.code} fills={fills[i]} />)}
    </div>
  );
}
