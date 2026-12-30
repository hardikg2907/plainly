import { ArrowRightIcon, CheckIcon, XIcon } from "lucide-react";
import { type ComponentProps, Fragment, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { BOXED } from "./parts";
import { HelpPage, ModelReply } from "./reply-parts";
import { now, wait } from "./shapes";

// What both halves of the lesson on agentic search draw: the way of a question, the list of a search, and one square for each question.

export const LIT = "border-[1.5px] border-foreground bg-accent";
export const OFF = "Thinking off, temperature\u00a00";

/** Boxes in a row, with an arrow between two of them. A dashed box is a step that never happened. */
export const Flow = ({ parts, className }: { parts: { text: ReactNode; on?: boolean; missing?: boolean }[]; className?: string }) => (
  <div className={cn("flex w-full items-center justify-center gap-[0.1em] min-[900px]:gap-[0.2em]", className)}>
    {parts.map((p, i) => (
      <Fragment key={i}>
        {i ? <ArrowRightIcon aria-hidden="true" strokeWidth={2} className="sc-fade size-[0.9em] shrink-0" style={wait(i * 180 - 90)} /> : null}
        <span {...now(!!p.on)} className={cn(BOXED, "t-small sc-in min-w-0 !px-[0.3em] text-center min-[900px]:!px-[0.45em] leading-tight font-semibold", typeof p.text === "string" && !p.text.includes(" ") && "shrink-0", p.on && LIT, p.missing && "border-[1.5px] border-dashed border-foreground")} style={wait(i * 180)}>{p.text}</span>
      </Fragment>
    ))}
  </div>
);

export interface Hit { rank: number; title: string; on?: boolean }
/** The titles that a search gives back, by rank. `cut` draws the line under the ranks that go into the prompt. */
export const Hits = ({ list, cut, title }: { list: Hit[]; cut?: number; title?: ReactNode }) => (
  <div className="w-full text-left">
    {title ? <p className="t-small mb-[0.2em] text-muted-foreground">{title}</p> : null}
    <ol className="t-small overflow-hidden rounded-lg border bg-card py-[0.2em]">
      {list.map((h, i) => (
        <Fragment key={h.rank}>
          {i && h.rank > list[i - 1]!.rank + 1 ? <li aria-label="more titles" className="px-[0.7em] leading-tight text-muted-foreground">...</li> : null}
          <li {...now(!!h.on)} className={cn("mx-[0.25em] flex gap-[0.6em] rounded border-[1.5px] border-transparent px-[0.45em] py-[0.05em]", h.on && "border-foreground bg-accent font-semibold")}><b className="w-[1.4em] shrink-0 text-right font-semibold tabular-nums">{h.rank}</b>{h.title}</li>
          {h.rank === cut ? <li className="my-[0.15em] flex items-center gap-[0.5em] px-[0.5em] font-semibold"><span aria-hidden="true" className="h-[1.5px] flex-1 bg-foreground" />only these go into the prompt<span aria-hidden="true" className="h-[1.5px] flex-1 bg-foreground" /></li> : null}
        </Fragment>
      ))}
    </ol>
  </div>
);

/** "right" is a right answer, and "no" one that is not. Where the words tell why: a false answer, no answer to the question, or no end after 10 steps. */
export type Kind = "right" | "no" | "false" | "none" | "limit" | "ask";
const CELL: Record<Kind, string> = {
  right: "border-foreground bg-foreground text-background", no: "border-bad bg-bad-soft text-bad", false: "border-bad bg-bad-soft text-bad",
  none: "border-dashed border-foreground bg-card", limit: "border-dashed border-foreground bg-card", ask: "border-dashed border-foreground bg-card",
};
const Cell = ({ kind, framed, className, ms }: { kind: Kind; framed?: boolean; className?: string; ms?: number }) => (
  <i aria-hidden="true" className={cn("grid place-items-center rounded-[0.22em] border-[1.5px] not-italic", CELL[kind], framed && "outline-2 outline-offset-2 outline-foreground", ms !== undefined && "sc-in", className)} style={ms === undefined ? undefined : wait(ms)}>
    {kind === "right" ? <CheckIcon strokeWidth={3.2} className="size-[0.85em]" /> : kind === "false" || kind === "no" ? <XIcon strokeWidth={3.2} className="size-[0.9em]" /> : kind === "limit" ? <span className="text-[0.75em] leading-none font-semibold">10</span> : kind === "ask" ? <span className="text-[0.85em] leading-none font-semibold">?</span> : null}
  </i>
);
export const of = (n: number, kind: Kind): Kind[] => Array.from({ length: n }, () => kind);
/** One square for each question. `framed` marks some of them. */
export const Runs = ({ list, framed, className, name }: { list: Kind[]; framed?: (i: number) => boolean; className?: string; name?: ReactNode }) => (
  <div className="w-full text-left">
    {name ? <p className="t-small mb-[0.25em] flex justify-between gap-[0.6em] font-semibold">{name}</p> : null}
    <span className={cn("grid w-full grid-cols-10 gap-[0.32em]", className)}>{list.map((k, i) => <Cell key={i} kind={k} framed={framed?.(i)} ms={i * 12} className="h-[1.35em]" />)}</span>
  </div>
);
/** What the squares mean, one kind on a line. */
export const Kinds = ({ rows, className }: { rows: [Kind | "framed", ReactNode][]; className?: string }) => (
  <ul className={cn("t-small grid gap-[0.2em] self-start text-left", className)}>
    {rows.map(([kind, text], i) => <li key={i} className="flex items-center gap-[0.55em]">{kind === "framed" ? <i aria-hidden="true" className="m-[0.1em] block size-[0.95em] rounded-[0.22em] outline-2 outline-foreground" /> : <Cell kind={kind} className="size-[1.15em] shrink-0" />}<span>{text}</span></li>)}
  </ul>
);

/** A number stays on one line with its unit, so that a mark is never cut in two. */
export const tied = (text: string) => text.replace(/(\d) (kg|kilograms|days|minutes)/g, "$1\u00a0$2");
const tiedMarks = (marks?: ComponentProps<typeof HelpPage>["marks"]) => marks?.map((m) => ({ ...m, find: tied(m.find) }));
export const Page = ({ page, marks, ...rest }: ComponentProps<typeof HelpPage>) => <HelpPage page={tied(page)} marks={tiedMarks(marks)} {...rest} />;
export const Answer = ({ text, marks, ...rest }: ComponentProps<typeof ModelReply>) => <ModelReply text={tied(text)} marks={tiedMarks(marks)} {...rest} />;
