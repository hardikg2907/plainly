import type { ReactNode } from "react";
import { whole } from "@/components/rich-text";
import { cn } from "@/lib/utils";
import { Col as Column } from "./parts";
import { Ask, Mark, now, wait } from "./shapes";

// Cards, code and counts, first drawn for the lesson on structured output. What only that lesson draws stands in json-check-parts.tsx.

export const Col = ({ children, className }: { children: ReactNode; className?: string }) => <Column className={cn("!gap-[0.6em] min-[900px]:!text-[1.3em]", className)}>{children}</Column>;
export const C = ({ children }: { children: ReactNode }) => <code className="font-mono whitespace-nowrap">{children}</code>;
export const Small = ({ children, className, ms }: { children: ReactNode; className?: string; ms?: number }) => <p className={cn("t-small text-muted-foreground", ms !== undefined && "sc-fade", className)} style={ms === undefined ? undefined : wait(ms)}>{children}</p>;
export const Msg = ({ children }: { children: string }) => <Ask className="t-small self-start text-left">{whole(children)}</Ask>;
export const Card = ({ tag, children, className, on, ms }: { tag?: ReactNode; children?: ReactNode; className?: string; on?: boolean; ms?: number }) => (
  <div className={cn("w-full rounded-lg border bg-card px-[0.7em] py-[0.4em] text-left", on && "border-[1.5px] border-foreground", ms !== undefined && "sc-in", className)} style={ms === undefined ? undefined : wait(ms)} {...now(!!on)}>
    {tag ? <p className="t-small text-muted-foreground">{tag}</p> : null}
    {children}
  </div>
);
const CODE = "font-mono text-[max(var(--smallest),0.82em)] leading-snug break-words whitespace-pre-wrap";
/** What a model wrote, character for character. */
export const Raw = ({ children, tag = "the model wrote", className, on }: { children: ReactNode; tag?: ReactNode; className?: string; on?: boolean }) => (
  <Card tag={tag} className={className} on={on}><pre className={CODE}>{children}</pre></Card>
);
/** The text with each of these parts marked, at the first place where it stands. */
export const marked = (text: string, ...parts: string[]): ReactNode[] => parts.reduce<ReactNode[]>((done, part) => {
  const i = done.findIndex((node) => typeof node === "string" && node.includes(part));
  if (i < 0) return done;
  const node = done[i] as string, at = node.indexOf(part);
  return [...done.slice(0, i), node.slice(0, at), <Mark key={part}>{part}</Mark>, node.slice(at + part.length), ...done.slice(i + 1)];
}, [text]);

export interface Line { text: ReactNode; indent?: number; lit?: boolean }
/** Lines of JSON, such as a part of a schema. A marked line has a frame. */
export const Lines = ({ tag, lines, on }: { tag?: ReactNode; lines: Line[]; on?: boolean }) => (
  <Card tag={tag} on={on}>
    <div className={CODE}>
      {lines.map((l, i) => (
        <p key={i} className={cn("rounded border-[1.5px] border-transparent", l.lit && "border-foreground bg-accent font-semibold")} style={{ paddingLeft: `${0.2 + (l.indent ?? 0) * 1.2}em` }}>{l.text}</p>
      ))}
    </div>
  </Card>
);

export interface Count { label: ReactNode; value: number; all: number; lit?: boolean }
/** Counts as bars. Each bar is a share of all that it counts, and says of how many. */
export const Counts = ({ rows, title }: { rows: Count[]; title?: ReactNode }) => (
  <div className="w-full text-left">
    {title ? <p className="mb-[0.5em] font-semibold">{title}</p> : null}
    <ul className="flex flex-col gap-[0.55em]">
      {rows.map((r, i) => (
        <li key={i} className="sc-fade" style={wait(i * 180)} {...now(!!r.lit)}>
          <p className={cn("t-small", r.lit && "font-semibold")}>{r.label}</p>
          <p className="flex items-center gap-[0.6em]">
            <span className="relative block h-[1.1em] min-w-0 flex-1 rounded-[3px] border border-muted-foreground">
              {r.value ? <span aria-hidden="true" className="sc-bar absolute inset-y-0 left-0 min-w-[2px] rounded-[2px] bg-foreground" style={{ width: `${(100 * r.value) / r.all}%`, ...wait(i * 180 + 120) }} /> : null}
            </span>
            <b className="t-small w-[6.2em] text-right font-semibold tabular-nums">{r.value} of {r.all}</b>
          </p>
        </li>
      ))}
    </ul>
  </div>
);
