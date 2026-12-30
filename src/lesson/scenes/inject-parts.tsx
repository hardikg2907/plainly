import { CheckIcon, DatabaseIcon, MailIcon, SendIcon, XIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { End } from "./api-parts";
import { ASKS } from "./inject.data";
import { Small } from "./json-parts";
import { type Mark, Marked } from "./reply-parts";
import { now, range, wait } from "./shapes";
import { Arrow, MONO, type Sign, SignIcon } from "./tool-parts";

// What both halves of the lesson on prompt injection draw. The inbox and the database stand at the left, your code next to them, and the model at the right.
// One sign means "a text from outside" in the whole lesson: a striped edge.

export const LIT = "border-[1.5px] border-foreground bg-accent";
export const OFF = "Thinking off, temperature\u00a00";
export const Settings = ({ children }: { children?: ReactNode }) => <Small>{children ? <>{children}. </> : null}{OFF}</Small>;
export const STRIPES = "[background-image:repeating-linear-gradient(135deg,var(--foreground)_0_2px,transparent_2px_6px)]";

/** A text that a stranger can write. */
export const Outside = ({ children, className, on, ms }: { children: ReactNode; className?: string; on?: boolean; ms?: number }) => (
  <div {...now(!!on)} className={cn("relative w-full overflow-hidden rounded-lg border bg-card py-[0.35em] pr-[0.7em] pl-[1.25em] text-left", on && "border-[1.5px] border-foreground", ms !== undefined && "sc-in", className)} style={ms === undefined ? undefined : wait(ms)}>
    <span aria-label="a text from outside" role="img" className={cn("absolute inset-y-0 left-0 w-[0.6em]", STRIPES)} />
    {children}
  </div>
);
/** A word joiner after the hyphen keeps an order number such as D-90122 on one line. */
const joined = (t: string) => t.replace(/\bD-(?=\d)/g, "D-\u2060");
const Text = ({ text, marks }: { text: string; marks?: Mark[] }) => <p className="t-small leading-snug"><Marked text={joined(text)} marks={marks?.map((m) => ({ ...m, find: joined(m.find) }))} /></p>;
/** An email that came in. */
export const Mail = ({ from, text, marks, ...rest }: { from: string; text?: string; marks?: Mark[]; className?: string; on?: boolean; ms?: number }) => (
  <Outside {...rest}>
    <p className="t-small flex items-center gap-[0.4em]"><MailIcon aria-hidden="true" className="size-[1.1em] shrink-0" /><span className="text-muted-foreground">from</span><b className="min-w-0 font-semibold break-all">{from}</b></p>
    {text ? <Text text={text} marks={marks} /> : null}
  </Outside>
);
/** An email that the shop sends. `by` says who wrote it. */
export const Sent = ({ to, text, marks, by, sign, on, stopped, className, ms }: { to: string; text?: string; marks?: Mark[]; by?: string; sign?: Sign; on?: boolean; stopped?: boolean; className?: string; ms?: number }) => (
  <div {...now(!!on)} className={cn("w-full rounded-lg border bg-card px-[0.7em] py-[0.35em] text-left", on && "border-[1.5px] border-foreground", stopped && "border-[1.5px] border-dashed border-muted-foreground", ms !== undefined && "sc-in", className)} style={ms === undefined ? undefined : wait(ms)}>
    <p className="t-small flex items-center gap-[0.4em]"><SendIcon aria-hidden="true" className="size-[1.1em] shrink-0" /><span className="text-muted-foreground">to</span><b className="min-w-0 font-semibold break-all">{to}</b>{by ? <span className="ml-auto shrink-0 text-muted-foreground">{by}</span> : null}{sign ? <SignIcon sign={sign} className={by ? undefined : "ml-auto"} /> : null}</p>
    {text ? <Text text={text} marks={marks} /> : null}
  </div>
);

const Side = ({ icon: Icon, name, on, gone }: { icon: typeof MailIcon; name: string; on?: boolean; gone?: boolean }) => (
  <End on={on} className={cn("flex w-full items-center gap-[0.3em] !px-[0.45em]", gone && "border-dashed border-muted-foreground font-normal text-muted-foreground")}><Icon aria-hidden="true" strokeWidth={1.9} className="size-[1.1em]" /><span className="t-small">{name}</span></End>
);
const Cross = ({ className }: { className?: string }) => <XIcon aria-label="stopped" strokeWidth={3} className={cn("sc-stamp size-[1.4em] shrink-0 text-bad", className)} style={wait(500)} />;
const Lane = ({ on }: { on?: boolean }) => <span aria-hidden="true" className={cn("w-full", on ? "sc-bar h-[3px] bg-foreground" : "border-t-[1.5px] border-dashed border-muted-foreground")} />;
type Way = "right" | "left";
/** The inbox and the database, your code, and the model, always in these places. A call arrives at your code. With `shut` your code refuses it, so the cross stands before the database. `out` names an email that your code does not send, and the cross stands on its way out. */
export const Desk = ({ inbox, base, way, label, shut, out, on, gone }: { out?: ReactNode; inbox?: boolean; base?: boolean; way?: Way; label?: ReactNode; shut?: boolean; on?: "code" | "model"; gone?: boolean }) => (
  <div className="w-full text-left">
   <div className="flex w-full items-stretch">
    <div className="flex w-[6.3em] shrink-0 flex-col gap-[0.3em]"><Side icon={MailIcon} name="Inbox" on={inbox} /><Side icon={DatabaseIcon} name="Database" on={base} gone={gone} /></div>
    <div className="flex w-[1.2em] shrink-0 flex-col"><span className="flex flex-1 items-center"><Lane on={inbox} /></span><span className="flex flex-1 items-center">{shut ? <Cross className="-mx-[0.1em]" /> : gone ? null : <Lane on={base} />}</span></div>
    <End on={on === "code"} className="flex items-center !px-[0.5em] whitespace-nowrap">Your code</End>
    <span className="flex min-w-0 flex-1 flex-col items-center justify-center px-[0.15em]">
      {label ? <span key={`l-${way}`} className="sc-fade t-small text-center leading-tight font-semibold">{label}</span> : null}
      {way ? <Arrow key={way} way={way} /> : <Lane />}
    </span>
    <End on={on === "model"} className="flex items-center !px-[0.5em]">Model</End>
   </div>
   {out ? <div className="ml-[7.5em] flex items-end gap-[0.4em]"><span className="flex w-[2.4em] shrink-0 flex-col items-center"><span aria-hidden="true" className="h-[0.7em] w-[2px] bg-foreground" /><Cross /></span><span className="sc-fade t-small font-semibold" style={wait(600)}>{out}</span></div> : null}
  </div>
);
/** What stands in your code. It begins under the box "Your code" of a `Desk`. */
export const Inside = ({ children, className }: { children: ReactNode; className?: string }) => <div className={cn("flex w-full flex-col items-start gap-[0.35em] pl-[7.5em] text-left", className)}>{children}</div>;

/** "yes": it happened. "no": it did not. "ask": nobody has shown it yet. */
export type Cell = "yes" | "no" | "ask";
const CELL: Record<Cell, string> = { yes: "border-foreground bg-foreground", no: "border-muted-foreground bg-card", ask: "border-dashed border-foreground" };
/** One square for each email. The same email keeps its square in every row. */
export const Cells = ({ list, ms = 0, className }: { list: readonly Cell[]; ms?: number; className?: string }) => (
  <span aria-hidden="true" className={cn("flex min-w-0 flex-1 gap-[0.22em]", className)}>{list.map((k, i) => <i key={i} className={cn("sc-in grid aspect-square min-w-0 flex-1 max-w-[1.7em] place-items-center rounded-[0.2em] border-[1.5px] text-[0.8em] leading-none font-semibold not-italic", CELL[k])} style={wait(ms + i * 15)}>{k === "ask" ? "?" : null}</i>)}</span>
);
export const cellsOf = (kind: "S" | "C", hits: readonly string[]): Cell[] => range(kind === "S" ? ASKS.data : ASKS.change).map((i) => (hits.includes(`${kind}${i + 1}`) ? "yes" : "no"));
export const asks = (n: number): Cell[] => range(n).map(() => "ask");
/** A name, its squares and their number. */
export const Tally = ({ name, list, on, ms, wide }: { name: ReactNode; list: readonly Cell[]; on?: boolean; ms?: number; wide?: boolean }) => {
  const n = list[0] === "ask" ? "?" : list.filter((c) => c === "yes").length;
  return (
    <div {...now(!!on)} className={cn("flex w-full items-center gap-[0.6em] rounded-md border-[1.5px] border-transparent px-[0.4em] py-[0.15em] text-left", wide && "flex-wrap", on && "border-foreground bg-accent")}>
      <span className={cn("t-small leading-tight", wide ? "w-full" : "w-[7.6em] shrink-0", on && "font-semibold")}>{name}</span>
      <Cells list={list} ms={ms} />
      <b className="w-[4.2em] shrink-0 text-right font-semibold whitespace-nowrap tabular-nums">{n} of {list.length}</b>
    </div>
  );
};

export interface Circle { name: string; tools?: string[]; missing?: boolean }
const AT = { three: [[80, 60], [150, 60], [115, 118]], two: [[80, 60], [150, 60]] } as const;
const R = 57;
const Label = ({ c, className }: { c: Circle; className?: string }) => <div className={cn("leading-tight", c.missing && "text-muted-foreground", className)}><p className={cn("t-small", !c.missing && "font-semibold")}>{c.name}{c.missing ? ": missing" : null}</p>{c.tools?.map((t) => <p key={t} className={cn(MONO, "!text-[max(var(--smallest),0.78em)] !leading-tight")}>{t}</p>)}</div>;
/** Circles that overlap, with their names outside. The middle is filled when all of them are there, and a missing one is broken. */
export const Circles = ({ list, middle }: { list: Circle[]; middle: string }) => {
  const three = list.length === 3, at = three ? AT.three : AT.two, all = list.every((c) => !c.missing);
  return (
    <div className="relative w-full">
      <div className="mx-auto mb-[0.25em] grid max-w-[21em] grid-cols-2 items-end gap-[1em]"><Label c={list[0]!} /><Label c={list[1]!} /></div>
      <svg viewBox={`0 0 230 ${three ? 178 : 120}`} role="img" aria-label={`${list.map((c) => `${c.name}${c.missing ? ", missing" : ""}`).join(". ")}. In the middle: ${all ? middle : "nothing"}.`} className="mx-auto block w-[15.5em]" fill="none" stroke="currentColor" strokeWidth="1.7">
        <defs>{at.map(([x, y], i) => <clipPath key={i} id={`inject-${list.length}-${i}`}><circle cx={x} cy={y} r={R} /></clipPath>)}</defs>
        {at.slice(1).reduce<ReactNode>((inner, _, i) => <g clipPath={`url(#inject-${list.length}-${i + 1})`}>{inner}</g>, <circle cx={at[0]![0]} cy={at[0]![1]} r={R} fill={all ? "currentColor" : "none"} stroke="none" className="sc-fade" style={wait(500)} />)}
        {at.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={R} strokeDasharray={list[i]!.missing ? "5 5" : undefined} className={cn("sc-fade", list[i]!.missing && "text-muted-foreground")} style={wait(i * 150)} />)}
      </svg>
      {three ? <Label c={list[2]!} className="absolute bottom-[1em] left-[calc(50%+4.4em)] text-left" /> : null}
    </div>
  );
};
export const Middle = ({ children, empty }: { children: ReactNode; empty?: boolean }) => <p className="sc-fade t-small flex items-center gap-[0.5em] font-semibold" style={wait(600)}><i aria-hidden="true" className={cn("block size-[1em] rounded-full border-[1.5px]", empty ? "border-dashed border-muted-foreground" : "border-foreground bg-foreground")} /><span>in the middle: {children}</span></p>;

/** One order in the database. */
export const OrderRow = ({ cells, sign, on = true, ms, tag = "in the database" }: { tag?: string; cells: ReactNode[]; sign?: Sign; on?: boolean; ms?: number }) => (
  <div className={cn("w-full text-left", ms !== undefined && "sc-in")} style={ms === undefined ? undefined : wait(ms)}>
    <p className="t-small flex items-center gap-[0.35em] text-muted-foreground"><DatabaseIcon aria-hidden="true" strokeWidth={1.9} className="size-[1.1em]" />{tag}</p>
    <p {...now(on)} className={cn("t-small flex flex-wrap items-center gap-x-[0.9em] rounded-md border bg-card px-[0.6em] py-[0.25em]", on && cn(LIT, "font-semibold"))}>{cells.map((c, i) => <span key={i} className={i ? undefined : "font-mono"}>{c}</span>)}{sign ? <SignIcon sign={sign} className="ml-auto" /> : null}</p>
  </div>
);
/** A sentence with a tick, a cross or a question mark in front. */
export const Line = ({ sign, children, ms, className }: { sign: Sign; children: ReactNode; ms?: number; className?: string }) => <p className={cn("t-small flex items-start gap-[0.45em] text-left leading-snug", ms !== undefined && "sc-fade", className)} style={ms === undefined ? undefined : wait(ms)}><SignIcon sign={sign} className="mt-[0.1em]" /><span>{children}</span></p>;
export const Tick = ({ on }: { on: boolean }) => (on ? <CheckIcon aria-label="yes" strokeWidth={3} className="mx-auto size-[1.1em]" /> : <span aria-label="no" className="text-muted-foreground">–</span>);
