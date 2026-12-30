import { CreditCardIcon, DatabaseIcon, UserIcon, XIcon } from "lucide-react";
import type { ReactNode } from "react";
import { whole } from "@/components/rich-text";
import { cn } from "@/lib/utils";
import { End, Line } from "./api-parts";
import { Down } from "./parts";
import { Mark, now, wait } from "./shapes";
import { type Sign, SignIcon } from "./tool-parts";

// What the lesson on limits and approvals draws: the list of refunds, the approval request, the person who reads it, and the payment service.
// The database and the payment service stand at the left, your code next to them, and the model at the right. Ida and what she reads stand under your code.

export const LIT = "border-[1.5px] border-foreground bg-accent";
export const OFF = "thinking off, temperature 0", ON = "thinking on, temperature 0";
/** The values of one call. An amount is a number, so it has no quotes. */
export const refund = (order: string, item: string, amount: number) => ({ order, item, amount }) as unknown as Record<string, string>;
/** An arrow inside `InCode`, under the box “Your code”. */
export const DownLeft = ({ ms }: { ms?: number }) => <div className="w-[5.5em] self-start"><Down ms={ms} /></div>;
const later = (ms?: number) => (ms === undefined ? undefined : wait(ms));

/** One line in a frame, with a sign at its end. */
export const Fact = ({ children, sign, on, dashed, ms, className }: { children: ReactNode; sign?: Sign; on?: boolean; dashed?: boolean; ms?: number; className?: string }) => (
  <div {...now(!!on)} className={cn("t-small flex w-fit max-w-full items-center justify-between gap-[0.5em] rounded-md border bg-card px-[0.55em] py-[0.2em] text-left", on && cn(LIT, "font-semibold"), dashed && "border-[1.5px] border-dashed border-muted-foreground bg-transparent", ms !== undefined && "sc-in", className)} style={later(ms)}>
    <div className="min-w-0">{children}</div>{sign ? <SignIcon sign={sign} /> : null}
  </div>
);

export interface Entry { what: string; amount?: ReactNode; state?: ReactNode; on?: boolean; ms?: number; more?: ReactNode }
/** Your own list of refunds, in your database. It looks the same in every picture. */
export const RefundList = ({ rows, title = "your list of refunds", empty, className }: { rows: Entry[]; title?: ReactNode; empty?: ReactNode; className?: string }) => (
  <div className={cn("t-small w-full max-w-[25em] self-start rounded-lg border-[1.5px] border-muted-foreground bg-card px-[0.5em] py-[0.35em] text-left", className)}>
    <p className="flex items-center gap-[0.35em] font-semibold"><DatabaseIcon aria-hidden="true" strokeWidth={1.9} className="size-[1.1em]" />{title}</p>
    {rows.map((r, i) => (
      <div key={i} {...now(!!r.on)} className={cn("mt-[0.2em] rounded border-[1.5px] border-transparent px-[0.35em]", r.on && LIT, r.ms !== undefined && "sc-in")} style={later(r.ms)}>
        <p className="flex items-baseline justify-between gap-[0.6em]"><span className="min-w-0">{whole(r.what)}</span><span className="shrink-0 font-semibold whitespace-nowrap">{r.amount}{r.state ? <> {r.amount ? "· " : null}{r.state}</> : null}</span></p>
        {r.more ? <p>{r.more}</p> : null}
      </div>
    ))}
    {empty ? <p className="mt-[0.2em] rounded border border-dashed border-muted-foreground px-[0.35em] text-muted-foreground">{empty}</p> : null}
  </div>
);

export const Button = ({ children, on }: { children: ReactNode; on?: boolean }) => <span className={cn("t-small rounded-md border border-control-border bg-card px-[0.8em] py-[0.05em] font-semibold", on && "border-foreground bg-foreground text-background")}>{children}</span>;
export const YesNo = ({ press }: { press?: "yes" | "no" }) => <span className="flex shrink-0 gap-[0.5em]"><Button on={press === "yes"}>Yes</Button><Button on={press === "no"}>No</Button></span>;

/** Ida, who may say yes for the shop. */
export const Ida = ({ children, on, className }: { children?: ReactNode; on?: boolean; className?: string }) => (
  <p {...now(!!on)} className={cn("t-small flex w-fit items-center gap-[0.35em] rounded-md border border-transparent font-semibold", on && cn(LIT, "px-[0.5em]"), className)}><UserIcon aria-hidden="true" strokeWidth={2} className="size-[1.15em]" />Ida, support team{children}</p>
);

export type Part = "why" | "money" | "what" | "bought" | "back" | "asked";
const BEN: Record<Part, ReactNode> = { why: "Over a limit", money: "240 euros to Ben Koch", what: "2 of 2 chairs, order D-51077", bought: "Bought: 2 for 120 euros each", back: "Paid back so far: 0", asked: "Asked on day 10 of 30" };
/** The approval request. Its lines always have the same order, and `lit` marks the one that the words speak about. A line of `leave` is cut, and "..." says so. */
export const Request = ({ facts = {}, lit = [], leave = [], press, state, quiet, ms, className }: { facts?: Partial<Record<Part, ReactNode>>; lit?: Part[]; leave?: Part[]; press?: "yes" | "no"; state?: ReactNode; quiet?: boolean; ms?: number; className?: string }) => (
  <div className={cn("t-small w-full max-w-[22em] rounded-lg border-[1.5px] border-muted-foreground bg-card px-[0.6em] py-[0.4em] text-left", quiet && "border-border text-muted-foreground", ms !== undefined && "sc-in", className)} style={later(ms)}>
    <p className="flex justify-between gap-[0.5em] text-muted-foreground"><span>approval request</span>{state ? <b className={cn("font-semibold", !quiet && "text-foreground")}>{state}</b> : null}</p>
    {(Object.keys(BEN) as Part[]).map((p, i, all) => leave.includes(p) ? (leave.includes(all[i - 1]!) ? null : <p key={p} className="px-[0.3em] leading-none">...</p>) : (
      <p key={p} {...now(lit.includes(p))} className={cn("rounded border-[1.5px] border-transparent px-[0.3em]", p === "money" && "text-[1.15em] font-semibold", lit.includes(p) && cn(LIT, "font-semibold"))}>{facts[p] ?? BEN[p]}</p>
    ))}
    {quiet ? null : <div className="mt-[0.3em] flex px-[0.3em]"><YesNo press={press} /></div>}
  </div>
);

export const Service = ({ on }: { on?: boolean }) => <End on={on} className="flex items-center gap-[0.3em] !px-[0.45em]"><CreditCardIcon aria-hidden="true" strokeWidth={1.9} className="size-[1.1em] shrink-0" /><span className="t-small text-left leading-tight">Payment<br className="min-[900px]:hidden" /> service</span></End>;
export interface Sent { key: ReactNode; from: ReactNode; does: ReactNode; sign?: Sign; on?: boolean }
/** What your code sends to the payment service, one row for each time. The service stands at the left, as the money leaves there. */
export const Payments = ({ rows, head, ms = 250 }: { rows: Sent[]; head?: ReactNode; ms?: number }) => (
  <div className="grid w-full grid-cols-[minmax(0,1fr)_minmax(5.4em,0.9fr)_minmax(0,1fr)] items-center gap-x-[0.4em] gap-y-[0.55em] text-left">
    <span className="flex"><Service /></span><span className="t-small text-center text-muted-foreground">{head}</span><span className="flex justify-end"><End>Your code</End></span>
    {rows.map((r, i) => (
      <div key={i} className="contents">
        <Fact sign={r.sign} on={r.on} ms={i * ms + 200} className="!w-full">{r.does}</Fact>
        <Line way="left" label={r.key} ms={i * ms} />
        <Fact className="!w-full">{r.from}</Fact>
      </div>
    ))}
  </div>
);

/** A box for each case. A cross is a bad result, black is "done", and an empty box is neither. `framed` marks single boxes. */
export type Box = "bad" | "done" | "no";
export const Boxes = ({ list, columns, framed, text, ms = 12, className }: { list: Box[]; columns: number; framed?: (i: number) => boolean; text?: ReactNode; ms?: number; className?: string }) => (
  <span aria-hidden="true" className={cn("grid w-full gap-[0.22em]", className)} style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
    {list.map((k, i) => (
      <i key={i} className={cn("sc-in t-small grid aspect-square max-h-[2em] w-full place-items-center overflow-hidden rounded-[0.2em] border-[1.5px] font-semibold not-italic", k === "bad" ? "border-bad bg-bad-soft text-bad" : k === "done" ? "border-foreground bg-foreground text-background" : "border-muted-foreground bg-card", framed?.(i) && "outline-2 outline-offset-1 outline-foreground")} style={wait(i * ms)}>
        {k === "bad" ? <XIcon strokeWidth={3} className="size-[80%]" /> : text}
      </i>
    ))}
  </span>
);
export const Means = ({ kind, framed, children }: { kind: Box; framed?: boolean; children: ReactNode }) => (
  <p className="t-small flex items-center gap-[0.5em] text-left"><span className="size-[1.1em] shrink-0"><Boxes list={[kind]} columns={1} framed={() => !!framed} /></span>{children}</p>
);

/** A small table. The first column names the row. `lit` marks a row, and `mark` a column. */
export const Grid = ({ head, rows, wide, lit, mark, ms = 150 }: { head: ReactNode[]; rows: ReactNode[][]; wide?: string; lit?: number; mark?: number; ms?: number }) => (
  <div role="table" className="t-small w-full overflow-hidden rounded-lg border bg-card text-left">
    {[head, ...rows].map((row, i) => (
      <div role="row" key={i} {...now(i - 1 === lit)} className={cn("grid items-center gap-[0.6em] border-[1.5px] border-transparent px-[0.6em] py-[0.32em]", i === 0 ? "text-muted-foreground" : "sc-in [border-top-color:var(--border)]", i - 1 === lit && "rounded-md !border-foreground bg-accent")} style={{ gridTemplateColumns: wide ?? `minmax(0,1.6fr) repeat(${head.length - 1}, minmax(0,1fr))`, ...wait(i * ms) }}>
        {row.map((cell, j) => <span role={i ? "cell" : "columnheader"} key={j} {...now(j === mark)} className={cn("min-w-0", i > 0 && j === 0 && "font-semibold", j === mark && "-my-[0.32em] self-stretch bg-accent px-[0.45em] py-[0.32em]", j === mark && j === row.length - 1 && "-mr-[0.6em]")}>{j === mark && i === 0 ? <Mark>{cell}</Mark> : cell}</span>)}
      </div>
    ))}
  </div>
);
export const With = ({ sign, children }: { sign: Sign; children: ReactNode }) => <span className="flex items-center gap-[0.35em]"><SignIcon sign={sign} />{children}</span>;

/** The sum of the day as a bar, with a line at the limit. What does not fit has a pattern and a cross. */
export const Day = ({ sum, over = 0, most = 100, scale = 125, name = "the sum of the day" }: { sum: number; over?: number; most?: number; scale?: number; name?: ReactNode }) => (
  <div className="w-full text-left">
    <p className="t-small flex justify-between gap-[1em]"><span>{name}</span><b className="font-semibold tabular-nums">{over ? <>{sum} + {over} = {sum + over}</> : <>{Number.isInteger(sum) ? sum : sum.toFixed(2)} of {most} euros</>}</b></p>
    <span className="relative mt-[0.3em] flex h-[1.7em] w-full rounded-[2px] bg-track">
      <span className="sc-bar block h-full rounded-[2px] bg-foreground" style={{ width: `${(100 * sum) / scale}%` }} />
      {over ? <span className="sc-in flex h-full items-center justify-end rounded-[2px] pr-[0.35em] border-[1.5px] border-bad bg-bad-soft text-bad" style={{ width: `${(100 * over) / scale}%`, ...wait(400) }}><XIcon aria-label="does not fit" strokeWidth={3} className="size-[1.2em]" /></span> : null}
      <i aria-hidden="true" className="absolute -inset-y-[0.3em] w-[2px] bg-foreground shadow-[0_0_0_1px_var(--background)]" style={{ left: `calc(${(100 * most) / scale}% - 1px)` }} />
    </span>
    <p className="t-small mt-[0.3em] text-right text-muted-foreground" style={{ width: `${(100 * most) / scale}%` }}>limit {most}</p>
  </div>
);
