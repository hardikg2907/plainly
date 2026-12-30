import { DatabaseIcon, XIcon } from "lucide-react";
import { Children, type ReactNode } from "react";
import { whole } from "@/components/rich-text";
import { cn } from "@/lib/utils";
import { line } from "./call-line";
import { SIX } from "./context.data";
import { now, range, wait } from "./shapes";
import { MONO, type Sign, SignIcon } from "./tool-parts";

// What both halves of the lesson on context engineering draw: the context as a stack, and lengths in tokens.
// The stack has one order in all pictures: rules and tools, the summary, the customer’s own words, what is done, and then messages, calls and results.
// A broken frame is a part that is missing, a grey part is the same in each step, and a black frame is what the words speak about.

const LIT = "border-[1.5px] border-foreground bg-accent";
const ROW = "t-small min-w-0 rounded-md border bg-card px-[0.5em] py-[0.12em] leading-snug";
/** Ana’s message, cut to one line. */
export const LAMP = "“Please refund the lamp in order D-48213. ...”";
export const CLEARED = "[Old tool result cleared]";
export const OFF = "thinking off, temperature 0";
/** An order number such as D-67409 stays on one line. */
const kept = (text: ReactNode) => (typeof text === "string" ? whole(text) : Array.isArray(text) ? Children.toArray(text.map((t) => (typeof t === "string" ? whole(t) : t))) : text);
const later = (ms?: number) => (ms === undefined ? undefined : wait(ms));

/** One picture. It begins at the same height on every screen of its step. */
export const Page = ({ children, className }: { children: ReactNode; className?: string }) => (
  <div data-stay className={cn("mx-auto flex min-h-[40vh] w-full max-w-[42em] flex-col gap-[0.6em] min-[900px]:min-h-[min(22em,64vh)] min-[900px]:gap-[0.8em] min-[900px]:text-[1.35em]", className)}>{children}</div>
);
export const Test = ({ children, on = OFF }: { children?: ReactNode; on?: string }) => <p className="t-small text-center text-muted-foreground">{children} {on}</p>;

/** All that the model reads in one call. */
export const Context = ({ children, name = "context", className }: { children: ReactNode; name?: ReactNode; className?: string }) => (
  <div className={cn("w-full min-w-0 rounded-xl border-[1.5px] border-foreground bg-panel px-[0.45em] pt-[0.1em] pb-[0.45em] text-left", className)}>
    <p className="t-small font-semibold">{name}</p>
    <div className="mt-[0.1em] grid gap-[0.2em]">{children}</div>
  </div>
);
const Row = ({ children, on, className, ms }: { children: ReactNode; on?: boolean; className?: string; ms?: number }) => <div {...now(!!on)} className={cn(ROW, on && LIT, ms !== undefined && "sc-in", className)} style={later(ms)}>{children}</div>;
/** The two parts that are the same in each step. */
export const Fixed = ({ sign }: { sign?: Sign }) => (
  <div className="grid grid-cols-2 gap-[0.2em]">
    <Row on={!!sign} className="flex items-center justify-between bg-track"><span>system prompt</span>{sign ? <SignIcon sign={sign} /> : null}</Row><Row className="bg-track">tool definitions</Row>
  </div>
);
/** What the customer wrote. */
export const Wrote = ({ children, on }: { children: ReactNode; on?: boolean }) => <Row on={on} className="rounded-xl rounded-bl-[0.1875rem] border-control-border font-medium">{kept(children)}</Row>;
/** A text that somebody made for the context: the summary of a model, or a list of your code. */
export const Text = ({ name, children, on, ms }: { name: ReactNode; children?: ReactNode; on?: boolean; ms?: number }) => <Row on={on} ms={ms}><b className="font-semibold">{name}</b>{children ? <div>{kept(children)}</div> : null}</Row>;
/** Where a picture leaves out a part of the stack. */
export const Cut = ({ children }: { children: ReactNode }) => <p className="t-small px-[0.5em] leading-snug text-muted-foreground">... {children}</p>;
/** A fact that the model needs, and that stands nowhere in the text. */
export const Absent = ({ children, ms }: { children: ReactNode; ms?: number }) => <Missing ms={ms}><span className="flex items-center justify-between gap-[0.5em]"><span>{children}: not there</span><SignIcon sign="bad" /></span></Missing>;
export const Missing = ({ children, ms }: { children: ReactNode; ms?: number }) => <p className={cn(ROW, "border-[1.5px] border-dashed border-foreground bg-transparent font-semibold", ms !== undefined && "sc-in")} style={later(ms)}>{children}</p>;

export type State = "full" | "cleared" | "gone";
/** A tool call and its result. With `short`, a phone shows that in place of the call, and both stand in one line there too. */
export const Step = ({ n, call, short, result, state = "full", on, sign, ms }: { n?: ReactNode; call: ReactNode; short?: ReactNode; result?: ReactNode; state?: State; on?: "call" | "result" | "both"; sign?: Sign; ms?: number }) => (state === "gone" ? <p className={cn(ROW, "border-[1.5px] border-dashed border-muted-foreground bg-transparent text-muted-foreground")}>call {n} and its result: gone</p> : (
  <div className={cn("grid gap-[0.1em]", short ? "grid-cols-[1fr_1.15fr] gap-[0.2em] min-[900px]:grid-cols-[1.2fr_1fr]" : result !== undefined && "min-[900px]:grid-cols-[1.2fr_1fr] min-[900px]:gap-[0.2em]", ms !== undefined && "sc-in")} style={later(ms)}>
    <Row on={on === "call" || on === "both"} className="flex items-baseline gap-[0.5em]">
      {n === undefined ? null : <span className="text-muted-foreground">{n}</span>}
      <code className={cn(MONO, "min-w-0 flex-1 break-words")}>{short ? <><span className="min-[900px]:hidden">{short}</span><span className="max-[899px]:hidden">{call}</span></> : call}</code>
      {sign ? <SignIcon sign={sign} className="self-center" /> : null}
    </Row>
    {result === undefined ? null : <Row on={on === "result" || on === "both"} className={cn("flex items-baseline gap-[0.4em]", !short && "max-[899px]:ml-[1.2em]")}><span aria-label="result:">→</span><span className={cn("min-w-0 flex-1", state === "cleared" && !on && "text-muted-foreground")}>{state === "cleared" ? CLEARED : result}</span>{sign ? <SignIcon sign={sign} className="self-center" /> : null}</Row>}
  </div>
));
export const CALLS = SIX.map(line);
export const BACK = ["delivered, 1 lamp, 49.9 euros", "“Done. 49.9 euros ...”", "1 title: “Parcel size limits”", "the page on parcel size", "5 titles", "the page on countries"];
/** The six calls for Ana. `states` says what is left of each. */
export const Run = ({ states = [], on = {}, bare, from = 1, to = 6, ms }: { states?: State[]; on?: Record<number, "call" | "result" | "both">; bare?: boolean; from?: number; to?: number; ms?: number }) => (
  <>{CALLS.map((call, i) => (i + 1 < from || i + 1 > to ? null : <Step key={i} n={i + 1} call={call} short={bare ? undefined : `${SIX[i]!.tool}(...)`} result={bare ? undefined : BACK[i]} state={states[i]} on={on[i + 1]} ms={ms === undefined ? undefined : i * ms} />))}</>
);

/** A context from far away: rules and tools, the message, and a call with its result in each row. */
export const Mini = ({ name, states, lit = [], second, word = "[...]", cut, children }: { name: ReactNode; states: State[]; lit?: number[]; /** What the second call is, when that matters. */ second?: string; /** What stands in place of a cleared result. */ word?: string; /** A line before this call, with a name for each side. */ cut?: { at: number; over: string; under: string }; children?: ReactNode }) => (
  <div className="flex min-w-0 flex-1 flex-col gap-[0.35em]">
    <p className="t-small leading-snug font-semibold max-[899px]:min-h-[3em]">{name}</p>
    <div className="grid gap-[0.18em] rounded-lg border-[1.5px] border-foreground bg-panel p-[0.3em]">
      <span className="t-small truncate rounded border bg-track px-[0.3em] leading-tight">rules, tools</span>
      <span className="t-small truncate rounded-lg rounded-bl-[0.1875rem] border border-control-border bg-card px-[0.4em] leading-tight">message</span>
      {states.map((s, i) => (
        <span key={i} className="contents">
          {cut?.at === i + 1 ? <span className="t-small flex flex-col text-center leading-tight font-semibold"><span>↑ {cut.over}</span><i className="block border-t-2 border-foreground" /><span>↓ {cut.under}</span></span> : null}
          <span {...now(lit.includes(i + 1))} className={cn("t-small grid grid-cols-2 gap-[0.18em] rounded leading-tight", lit.includes(i + 1) && "outline-2 outline-foreground")}>
            <span className={cn("rounded border bg-card px-[0.3em] whitespace-nowrap", s === "gone" && "border-dashed border-muted-foreground bg-transparent text-transparent")}>{i === 1 && second ? second : `call ${i + 1}`}</span>
            {s === "full" ? <span role="img" aria-label="the result" className="flex flex-col justify-center gap-[0.18em] rounded border bg-card px-[0.3em]"><i className="h-[0.16em] bg-foreground/60" /><i className="h-[0.16em] bg-foreground/60" /></span>
              : s === "cleared" ? <span role="img" aria-label="cleared" className="flex items-center justify-center rounded border bg-card text-muted-foreground">{word}</span>
              : <span role="img" aria-label="gone" className="rounded border border-dashed border-muted-foreground" />}
          </span>
        </span>
      ))}
    </div>
    {children}
  </div>
);

export type Tone = "grey" | "ink" | "plain" | "dash" | "over";
export interface Piece { v: number; tone: Tone; text?: ReactNode }
const TONE: Record<Tone, string> = { grey: "bg-track border-muted-foreground", ink: "bg-foreground border-foreground text-background", plain: "bg-card border-foreground", dash: "border-dashed border-foreground", over: "border-dashed border-foreground" };
/** Tokens as a length. All rows of one picture have the same `scale`, from 0. `end` is a line, such as the end of the window. */
export const Length = ({ name, value, parts, scale, end, strong, slim, ms = 0 }: { name: ReactNode; value?: ReactNode; parts: Piece[]; scale: number; end?: { at: number; name?: ReactNode }; strong?: boolean; slim?: boolean; ms?: number }) => (
  <div className="w-full text-left">
    <p className={cn("t-small flex flex-wrap items-baseline justify-between gap-x-[0.8em]", strong && "font-semibold")}><span>{name}</span>{value ? <b className="font-semibold tabular-nums">{value}</b> : null}</p>
    {end?.name ? <p className="t-small text-right font-semibold" style={{ width: `${(100 * end.at) / scale}%` }}>{end.name}</p> : null}
    <span className={cn("relative mt-[0.15em] flex w-full", slim ? "h-[1em]" : "h-[1.9em] min-[900px]:h-[2.4em]")}>
      {parts.map((p, i) => <span key={i} className={cn("sc-in t-small flex min-w-[2px] items-center justify-center overflow-hidden rounded-[2px] border font-semibold whitespace-nowrap", TONE[p.tone])} style={{ width: `${(100 * p.v) / scale}%`, ...wait(ms + i * 90) }}>{p.tone === "over" ? <XIcon aria-label="does not fit" strokeWidth={3} className="size-[1.2em] shrink-0 text-bad" /> : p.text}</span>)}
      {end ? <i aria-hidden="true" className="absolute -inset-y-[0.3em] w-[2px] bg-foreground shadow-[0_0_0_1px_var(--background)]" style={{ left: `calc(${(100 * end.at) / scale}% - 1px)` }} /> : null}
    </span>
  </div>
);

/** What the look of a part means. */
export const Swatch = ({ look, children }: { look: Tone; children: ReactNode }) => <span className="t-small flex items-center gap-[0.4em]"><i aria-hidden="true" className={cn("block size-[1em] shrink-0 rounded-[0.2em] border", TONE[look])} />{children}</span>;
export const Swatches = ({ children }: { children: ReactNode }) => <p className="flex flex-wrap justify-center gap-x-[1.4em] gap-y-[0.2em]">{children}</p>;

/** What stands in the database of the shop. */
export const Shop = ({ rows, sign, className }: { rows: [string, ReactNode][]; sign?: Sign; className?: string }) => (
  <div className={cn("t-small w-full rounded-lg border-[1.5px] border-muted-foreground bg-card px-[0.6em] py-[0.35em] text-left", className)}>
    <p className="flex items-center gap-[0.35em] font-semibold"><DatabaseIcon aria-hidden="true" strokeWidth={1.9} className="size-[1.1em]" />the shop’s database</p>
    {rows.map(([name, value], i) => <p key={name} className="flex gap-[0.4em]"><span className="text-muted-foreground">{name}:</span><span className={cn("min-w-0 flex-1", i === rows.length - 1 && "font-semibold")}>{value}</span>{sign && i === rows.length - 1 ? <SignIcon sign={sign} /> : null}</p>)}
  </div>
);

/** One square for each case, in one line. Black is a case that counts. `which` names the cases, so that the same case has the same place in each row. */
export const Cases = ({ yes = 0, of, which, className }: { yes?: number; of: number; which?: number[]; className?: string }) => (
  <span aria-hidden="true" className={cn("grid w-full max-w-[13em] grid-cols-10 gap-[0.2em]", className)}>{range(of).map((i) => <i key={i} className={cn("sc-in block aspect-square rounded-[0.2em] border-[1.5px]", (which ? which.includes(i) : i < yes) ? "border-foreground bg-foreground" : "border-muted-foreground bg-card")} style={wait(i * 40)} />)}</span>
);
