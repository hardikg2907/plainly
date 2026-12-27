import { ArrowDownIcon, ArrowRightIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Bars, Title, wait } from "./shapes";

// Small parts that more than one lesson draws. They are apart, so that a lesson does not load the pictures of another one.
export const BOXED = "rounded-md border bg-card px-[0.6em] py-[0.3em]";
export const ARROW = "size-[1.2em] shrink-0 text-muted-foreground";

export const Named = ({ name, children, className }: { name: ReactNode; children: ReactNode; className?: string }) => (
  <span className={cn("flex flex-col items-center gap-[0.3em] text-center", className)}>{children}<span className="t-small text-muted-foreground">{name}</span></span>
);

/** A box of the diagram of one layer. */
export const Part = ({ children, on, className, ms }: { children: ReactNode; on?: boolean; className?: string; ms?: number }) => (
  <p className={cn("rounded-lg border-[1.5px] border-muted-foreground bg-card px-[0.9em] py-[0.45em] text-center font-semibold", on && "border-foreground bg-accent", ms !== undefined && "sc-in", className)} style={ms === undefined ? undefined : wait(ms)}>{children}</p>
);
export const Down = ({ ms = 0 }: { ms?: number }) => <ArrowDownIcon aria-hidden="true" className={cn(ARROW, "sc-fade mx-auto")} style={wait(ms)} />;

const SHADE = ["bg-foreground/10", "bg-foreground/30", "bg-foreground/55", "bg-foreground/80"];
/** Each table of a model has its own numbers, so each gets its own `seed`. */
export const Table = ({ seed = 1 }: { seed?: number }) => <span aria-label="a table of numbers" role="img" className="grid grid-cols-3 gap-[0.15em] rounded-md border bg-card p-[0.35em]">{Array.from({ length: 9 }, (_, i) => <i key={i} className={cn("block size-[0.8em] rounded-[0.1em]", SHADE[(i * (seed + 1) * 3 + seed * 5 + (i >> (seed % 3))) % 4])} />)}</span>;

const NEXT = [["be", 2, 66.5], ["arrive", 1, 24.5], ["ship", 0, 9]] as const;
export const Logits = ({ probs }: { probs?: boolean }) => (
  <div className="w-full">
    {probs ? null : <Title className="!mb-[0.3em]">Say these are next tokens</Title>}
    <div className="text-left"><Bars label="4em" room={probs ? "3.4em" : "5.5em"} thick="1.2em" gap="0.35em" step={90} rows={NEXT.map(([w, logit, p], i) => ({ label: w, value: probs ? p / 100 : logit / 3, text: probs ? `${p}%` : `logit ${logit}`, tone: probs && !i ? "ink" : "quiet", strong: probs && !i }))} /></div>
  </div>
);

export const WIDE = "mx-auto w-full max-w-[26em] min-[900px]:text-[1.15em]";
/** For a picture with little in it, so that it does not look lost in a large panel. */
export const BIG = "min-[900px]:!text-[1.5em]";
export const Right = () => <ArrowRightIcon aria-hidden="true" className={ARROW} />;
export const Col = ({ children, className }: { children: ReactNode; className?: string }) => <div className={cn(WIDE, "flex flex-col items-center gap-[0.8em] text-center", className)}>{children}</div>;

/** A table with one column of names at the left. `lit` marks one row. */
/** `even` is for a table with no column of names, so that all columns stand the same way. */
export const Sheet = ({ head, rows, lit, even }: { head: string[]; rows: (string | number)[][]; lit?: number; even?: boolean }) => (
  <table className="border-separate text-center tabular-nums" style={{ borderSpacing: "0.2em" }}>
    <thead><tr>{head.map((h, i) => <th key={i} className="t-small px-[0.3em] align-bottom font-medium text-muted-foreground">{h}</th>)}</tr></thead>
    <tbody>
      {rows.map((row, r) => (
        <tr key={r} className={cn("sc-fade", lit === r && "font-semibold")} style={wait(r * 90)}>
          {row.map((cell, c) => <td key={c} className={cn("rounded-[0.25em] border bg-card px-[0.45em] py-[0.15em]", !c && !even && "text-right", lit === r && "border-[1.5px] border-foreground bg-accent")}>{cell}</td>)}
        </tr>
      ))}
    </tbody>
  </table>
);

/** The probabilities of "be", "arrive" and "ship". `lit` marks one of them. */
export const Chances = ({ probs, lit }: { probs: number[]; lit: string }) => (
  <div className="w-full text-left">
    <Bars label="4em" room="3.6em" thick="1.1em" gap="0.35em" step={90} rows={NEXT.map(([w], i) => ({ label: w, value: probs[i]!, text: `${(probs[i]! * 100).toFixed(1)}%`, tone: w === lit ? "ink" : "quiet", strong: w === lit }))} />
  </div>
);
