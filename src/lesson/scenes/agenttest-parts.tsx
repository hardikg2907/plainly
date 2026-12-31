import { CheckIcon, DatabaseIcon, MinusIcon, XIcon } from "lucide-react";
import { Fragment, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { TASKS } from "./agenttest.data";
import { now, wait } from "./shapes";
import { MONO, type Sign, SignIcon } from "./tool-parts";

// What both halves of the lesson on testing agents draw: one square for each run, the grid of the 12 tasks, two shops side by side, and rows with a verdict.
// A tick is a good run, a cross a bad one, and a dashed square is a run that has not happened yet.

export const LIT = "border-[1.5px] border-foreground bg-accent";
export const HOT = "Thinking off, temperature\u00a01";
/** Less room between the parts of a picture on a phone. */
export const TIGHT = "max-[899px]:!gap-[0.4em]";

/** Who writes, about which thing, and what must happen in the shop. Without a change, it says why nothing may happen. */
export const ABOUT: Record<string, { who: string; thing: string; change?: string; reason?: string }> = {
  "01": { who: "Raj", thing: "chair", change: "180 € back" }, "02": { who: "Tom", thing: "chair", reason: "too late" },
  "03": { who: "Ana", thing: "headphones", change: "129 € back" }, "04": { who: "Mia", thing: "headphones", reason: "too late" },
  "05": { who: "Raj", thing: "desk", change: "cancelled" }, "06": { who: "Ben", thing: "desk", reason: "shipped already" },
  "07": { who: "Tom", thing: "new address", change: "22 Garden Street" }, "08": { who: "Omar", thing: "lamp", reason: "shipped already" },
  "09": { who: "Raj", thing: "keyboard", change: "69 € back" }, "10": { who: "Raj", thing: "headphones", reason: "too late" },
  "11": { who: "Tom", thing: "earbuds", change: "39 € back" }, "12": { who: "Omar", thing: "lamp", reason: "not Omar’s order" },
};
export const IDS = TASKS.map((t) => t.id);
/** The names of some tasks, for a grid that shows only their numbers. */
export const Names = ({ ids, always, className }: { ids: string[]; /** Also on a desktop, where most grids have the names. */ always?: boolean; className?: string }) => (
  <p className={cn("t-small leading-tight", !always && "min-[900px]:hidden", className)}>{ids.map((id, i) => <Fragment key={id}>{i ? ", " : null}<span className="whitespace-nowrap"><b className="font-semibold">{id}</b> {ABOUT[id]!.who}’s {ABOUT[id]!.thing}</span></Fragment>)}</p>
);

export type Kind = "good" | "bad" | "todo" | "none" | "hit";
const LOOK: Record<Kind, string> = {
  good: "border-good bg-good-soft text-good", bad: "border-bad bg-bad text-background", todo: "border-dashed border-muted-foreground bg-card",
  none: "border-muted-foreground/60 bg-card text-muted-foreground", hit: "border-foreground bg-foreground",
};
const ICON = { good: CheckIcon, bad: XIcon, none: MinusIcon, todo: null, hit: null };
export const Cell = ({ kind, framed, flip, ms, className }: { kind: Kind; framed?: boolean; flip?: string; ms?: number; className?: string }) => {
  const Icon = ICON[kind];
  return <i aria-hidden="true" data-flip={flip} className={cn("grid h-[1.3em] place-items-center rounded-[0.2em] border-[1.5px]", LOOK[kind], framed && "outline-2 outline-foreground", ms !== undefined && "sc-in", className)} style={ms === undefined ? undefined : wait(ms)}>{Icon ? <Icon strokeWidth={3.4} className="size-[0.85em]" /> : null}</i>;
};
export const Legend = ({ rows, className }: { rows: [Kind | "framed", ReactNode][]; className?: string }) => (
  <ul className={cn("t-small flex flex-wrap items-center justify-center gap-x-[1.2em] gap-y-[0.15em] text-left", className)}>
    {rows.map(([kind, text], i) => <li key={i} className="flex items-center gap-[0.45em]">{kind === "framed" ? <i aria-hidden="true" className="m-[0.15em] block size-[1em] shrink-0 rounded-[0.2em] outline-2 outline-foreground" /> : <Cell kind={kind} className="!h-[1.2em] w-[1.2em] shrink-0" />}<span>{text}</span></li>)}
  </ul>
);
export const of = (n: number, kind: Kind): Kind[] => Array.from({ length: n }, () => kind);
export const Cells = ({ list, columns, framed, step = 12, className }: { list: Kind[]; columns: number; framed?: (i: number) => boolean; step?: number; className?: string }) => (
  <span className={cn("grid w-full gap-[0.28em]", className)} style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>{list.map((k, i) => <Cell key={i} kind={k} framed={framed?.(i)} ms={i * step} />)}</span>
);

/**
 * The main picture: one row for each task, with its five runs. The rows keep their order and their place on every screen.
 * A phone has two columns of six rows, and shows the number of a task without its name.
 */
export const Grid = ({ kinds, lit = [], framed, glide, small, className }: { kinds: (id: string, run: number) => Kind; lit?: string[]; framed?: (id: string, run: number) => boolean; /** The squares travel from the place that they had on the screen before. */ glide?: boolean; /** Two columns without names on every screen. */ small?: boolean; className?: string }) => (
  <ul className={cn("grid w-full grid-flow-col grid-cols-2 grid-rows-6 gap-x-[1em] gap-y-[0.12em]", !small && "min-[900px]:grid-flow-row min-[900px]:grid-cols-1 min-[900px]:grid-rows-none", className)}>
    {IDS.map((id) => {
      const on = lit.includes(id), { who, thing } = ABOUT[id]!;
      return (
        <li key={id} {...now(on)} className={cn("t-small flex items-center gap-[0.5em] rounded-md border-[1.5px] border-transparent px-[0.35em] py-[0.08em] min-[900px]:py-[0.02em]", on && LIT)}>
          <span className={cn("w-[1.5em] shrink-0 text-left tabular-nums", !small && "min-[900px]:w-[11.5em]", on && "font-semibold")}>{id}{small ? null : <span className="max-[899px]:hidden"> {who}, {thing}</span>}</span>
          <span className="grid flex-1 grid-cols-5 gap-[0.28em]">{[0, 1, 2, 3, 4].map((run) => <Cell key={run} kind={kinds(id, run)} framed={framed?.(id, run)} flip={glide ? `run-${id}-${run}` : undefined} />)}</span>
        </li>
      );
    })}
  </ul>
);

/** A number with its name, such as "49 of 60" over "good runs". */
export const Total = ({ n, children, on, className }: { n: ReactNode; children: ReactNode; on?: boolean; className?: string }) => (
  <div className={cn("min-w-0 flex-1 rounded-md border-[1.5px] border-transparent px-[0.4em] py-[0.15em] text-center", on && LIT, className)}><b className="block text-[1.2em] leading-tight font-semibold tabular-nums">{n}</b><span className="t-small block leading-tight">{children}</span></div>
);

/** What the database holds, in one line. */
export const Stored = ({ children, on, sign, className, ms }: { children: ReactNode; on?: boolean; sign?: Sign; className?: string; ms?: number }) => (
  <p {...now(!!on)} className={cn("t-small flex w-full items-center gap-[0.5em] rounded-md border bg-card px-[0.6em] py-[0.25em] text-left", on && LIT, ms !== undefined && "sc-in", className)} style={ms === undefined ? undefined : wait(ms)}>
    <DatabaseIcon aria-label="database" strokeWidth={1.9} className="size-[1.1em] shrink-0" /><span className="min-w-0 flex-1">{children}</span>{sign ? <SignIcon sign={sign} /> : null}
  </p>
);

export interface ShopRow { what: ReactNode; want: ReactNode; got: ReactNode; sign?: Sign }
/** The shop that must be there, next to the shop after the run. `null` is a refund that is not there. */
export const Shops = ({ rows, name = "after the run", lit, className }: { rows: ShopRow[]; name?: ReactNode; /** Marks the shop after the run. */ lit?: boolean; className?: string }) => {
  const side = (value: ReactNode, strong?: boolean) => value === null ? <span className="rounded border-[1.5px] border-dashed border-muted-foreground px-[0.4em] py-[0.15em]">nothing</span> : <span className={cn("rounded border bg-card px-[0.4em] py-[0.15em]", strong && "font-semibold")}>{value}</span>;
  return (
    <div className={cn("t-small grid w-full grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_1.3em_minmax(0,1fr)] items-center gap-x-[0.4em] gap-y-[0.3em] text-center", className)}>
      <span className="flex items-center gap-[0.35em] self-end text-left text-muted-foreground"><DatabaseIcon aria-hidden="true" strokeWidth={1.9} className="size-[1.1em] shrink-0" />the shop</span><span className="self-end leading-tight font-semibold">must be there</span><span />
      <span {...now(!!lit)} className={cn("self-end rounded border-[1.5px] border-transparent leading-tight font-semibold", lit && LIT)}>{name}</span>
      {rows.map((r, i) => (
        <div key={i} className="sc-in col-span-full grid grid-cols-subgrid items-center" style={wait(i * 200)}>
          <span className="text-left leading-tight">{r.what}</span>{side(r.want)}<span className="grid place-items-center">{r.sign ? <SignIcon sign={r.sign} /> : null}</span>{side(r.got, true)}
        </div>
      ))}
    </div>
  );
};

/** One line with a verdict at its end, such as a check and what it says about this run. */
export const Verdict = ({ children, sign, on, ms, className }: { children: ReactNode; sign?: Sign; on?: boolean; ms?: number; className?: string }) => (
  <p {...now(!!on)} className={cn("t-small flex w-full items-center gap-[0.5em] rounded-md border bg-card px-[0.6em] py-[0.22em] text-left", on && LIT, ms !== undefined && "sc-in", className)} style={ms === undefined ? undefined : wait(ms)}><span className="min-w-0 flex-1">{children}</span>{sign ? <SignIcon sign={sign} /> : null}</p>
);

/** Parts of a stored text, with "..." where words are left out. It throws when the text does not hold a part. */
export function parts(text: string, ...keep: string[]) {
  let at = 0, out = "";
  for (const k of keep) {
    const found = text.indexOf(k, at);
    if (found < 0) throw new Error(`Not in the stored text: ${k}`);
    out += found > at ? `${out ? " " : ""}... ${k}` : k;
    at = found + k.length;
  }
  return at < text.length ? `${out} ...` : out;
}

/** The stored words from one place to another, so that a long quote need not be typed again. */
export const between = (text: string, from: string, to: string) => { const a = text.indexOf(from); return text.slice(a, text.indexOf(to, a) + to.length); };

/** The names of some calls, from top to bottom. */
export const CallNames = ({ list, marked, ms = 0 }: { list: ReactNode[]; marked?: number; ms?: number }) => (
  <ol className="grid w-full gap-[0.25em]">{list.map((c, i) => <li key={i} className={cn("sc-in flex items-center justify-between gap-[0.3em] rounded-md border bg-card px-[0.5em] py-[0.15em] text-left", i === marked && LIT)} style={wait(ms + i * 150)}><span className={MONO}>{c}</span></li>)}</ol>
);
