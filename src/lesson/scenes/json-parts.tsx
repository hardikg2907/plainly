import { CheckIcon, TriangleAlertIcon, XIcon } from "lucide-react";
import type { ReactNode } from "react";
import { whole } from "@/components/rich-text";
import { cn } from "@/lib/utils";
import { BOXED, Col as Column } from "./parts";
import { Ask, Mark, now, wait } from "./shapes";

// The shapes of the lesson on structured output: the next tokens and the program that removes some, the two checks, and what a model wrote.

export const Col = ({ children, className }: { children: ReactNode; className?: string }) => <Column className={cn("!gap-[0.6em] min-[900px]:!text-[1.3em]", className)}>{children}</Column>;
export const C = ({ children }: { children: ReactNode }) => <code className="font-mono whitespace-nowrap">{children}</code>;
export const Small = ({ children, className, ms }: { children: ReactNode; className?: string; ms?: number }) => <p className={cn("t-small text-muted-foreground", ms !== undefined && "sc-fade", className)} style={ms === undefined ? undefined : wait(ms)}>{children}</p>;
export const Msg = ({ children }: { children: string }) => <Ask className="t-small self-start text-left">{whole(children)}</Ask>;
/** A crossed-out token. A line through three backticks is too small to read, so a code fence is crossed out by its name. */
export const Struck = ({ children }: { children: string }) => <s>{children.startsWith("```") ? "fence" : children}</s>;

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

/** A sign for a value that passes a check and is still wrong. */
export const Wrong = ({ children, ms }: { children: ReactNode; ms?: number }) => (
  <p className={cn("flex items-start gap-[0.4em] text-left font-semibold text-bad", ms !== undefined && "sc-in")} style={ms === undefined ? undefined : wait(ms)}>
    <TriangleAlertIcon aria-hidden="true" strokeWidth={2.2} className="mt-[0.18em] size-[1.05em] shrink-0" /><span>{children}</span>
  </p>
);

export interface Token { token: string; p: number; text?: string; out?: boolean; lit?: boolean }
/** The next tokens with their probabilities, as bars on one scale from 0 to 100%. A removed one is crossed out and has no bar. */
export const Tokens = ({ rows, signs = true }: { rows: Token[]; signs?: boolean }) => (
  <ul className="flex w-full flex-col gap-[0.25em]">
    {rows.map((r, i) => (
      <li key={r.token} className={cn("sc-fade grid grid-cols-[5em_minmax(0,1fr)_4.2em_1.1em] items-center gap-[0.5em] rounded border-[1.5px] border-transparent px-[0.2em] py-[0.1em]", r.lit && "border-foreground bg-accent")} style={wait(i * 90)} {...now(!!r.lit)}>
        <code className={cn("overflow-hidden text-right font-mono whitespace-pre", r.out && "text-muted-foreground")}>{r.out ? <Struck>{r.token}</Struck> : r.token}</code>
        <span className={cn("relative block h-[1em] rounded-[3px] border border-muted-foreground", r.out && "border-dashed")}>
          {r.out ? null : <span aria-hidden="true" className="sc-bar absolute inset-y-0 left-0 min-w-[2px] rounded-[2px] bg-foreground" style={{ width: `${100 * r.p}%`, ...wait(i * 90 + 150) }} />}
        </span>
        <b className="t-small text-right font-semibold tabular-nums">{r.text ?? `${Math.round(r.p * 100)}%`}</b>
        {r.out && signs ? <XIcon aria-label="removed" className="size-[1.1em] text-bad" /> : <span />}
      </li>
    ))}
  </ul>
);
/** The program that runs the model. It has the list of next tokens in its hands, and `rule` says what it allows. */
export const Program = ({ rule, children, on }: { rule?: ReactNode; children?: ReactNode; on?: boolean }) => (
  <div className={cn("w-full rounded-lg border-[1.5px] border-muted-foreground px-[0.5em] pt-[0.3em] pb-[0.5em]", on && "border-foreground")} {...now(!!on)}>
    <p className="t-small mb-[0.3em] flex flex-wrap items-baseline justify-between gap-x-[0.8em] text-left"><b className="font-semibold">the program</b>{rule ? <span className="text-muted-foreground">{rule}</span> : null}</p>
    {children}
  </div>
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

export type State = "pass" | "fail";
const NAMES = ["Check 1: the form", "Check 2: the values"];
/** One of the two checks of an answer. It has the same name, place and look wherever it stands. */
export const Gate = ({ n, state, on, children }: { n: 1 | 2; state?: State; on?: boolean; children?: ReactNode }) => (
  <div className={cn("w-full rounded-lg border-[1.5px] border-muted-foreground bg-card px-[0.7em] py-[0.3em] text-left", on && "border-foreground bg-accent")} {...now(!!on)}>
    <p className="flex items-center justify-between gap-[0.5em] font-semibold">
      {NAMES[n - 1]}
      {state === "pass" ? <CheckIcon aria-label="passes" strokeWidth={2.8} className="sc-stamp size-[1.2em] text-good" style={wait(300)} /> : state === "fail" ? <XIcon aria-label="does not pass" strokeWidth={2.8} className="sc-stamp size-[1.2em] text-bad" style={wait(300)} /> : null}
    </p>
    {children ? <div className="t-small mt-[0.15em]">{children}</div> : null}
  </div>
);
/** An answer on its way to the two checks, in one line. `lit` marks one field. */
export const Answer = ({ fields, lit, tag = "the answer", struck }: { fields: Record<string, unknown>; lit?: string; tag?: ReactNode; struck?: string }) => (
  <Card tag={tag}>
    <p className="font-mono text-[max(var(--smallest),0.82em)] leading-snug">
      {"{"}
      {Object.entries(fields).map(([name, value], i, all) => (
        <span key={name}>
          <span className={cn("inline-block whitespace-nowrap", name === lit && "rounded bg-accent font-bold underline underline-offset-[0.2em]", name === struck && "text-muted-foreground line-through")}>"{name}": {JSON.stringify(value)}</span>
          {i < all.length - 1 ? ", " : null}
        </span>
      ))}
      {"}"}
    </p>
  </Card>
);
export const Step = ({ children, on, ms }: { children: ReactNode; on?: boolean; ms?: number }) => (
  <p className={cn(BOXED, "w-full text-center font-semibold", on && "border-[1.5px] border-foreground bg-accent", ms !== undefined && "sc-in")} style={ms === undefined ? undefined : wait(ms)} {...now(!!on)}>{children}</p>
);
