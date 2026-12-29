import { CheckIcon, EqualIcon, MinusIcon, XIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { CantReadIcon, LuckyIcon } from "./reply-parts";
import { range, Ticks } from "./shapes";

// What both picture files of the lesson on graders draw: the signs, their key, and a square for each reply.

export const Tick = ({ label = "passes", className }: { label?: string; className?: string }) => <CheckIcon aria-label={label} className={cn("size-[1em] shrink-0 text-good", className)} strokeWidth={3} />;
export const Cross = ({ label = "fails", className }: { label?: string; className?: string }) => <XIcon aria-label={label} className={cn("size-[1em] shrink-0 text-bad", className)} strokeWidth={3} />;
export const Lucky = ({ className }: { className?: string }) => <LuckyIcon className={cn("size-[1em] text-bad", className)} />;
/** The sign for a reply that no check stopped. */
const None = () => <MinusIcon aria-hidden="true" className="size-[1em] text-muted-foreground" strokeWidth={3} />;

/** One sign with its name, under a picture. */
export const Key = ({ sign, children }: { sign: ReactNode; children: ReactNode }) => <span className="flex items-center gap-[0.35em]">{sign}<span>{children}</span></span>;
export const Keys = ({ children, className }: { children: ReactNode; className?: string }) => <div className={cn("t-small flex flex-wrap items-center justify-center gap-x-[1em] gap-y-[0.1em]", className)}>{children}</div>;
/** A small square as it stands in the grid, for the key. */
export const Sample = ({ children, framed, bad, good }: { children?: ReactNode; framed?: boolean; bad?: boolean; good?: boolean }) => (
  <span aria-hidden="true" className={cn("grid size-[1.35em] shrink-0 place-items-center rounded-[0.25rem] border bg-card", bad && "border-bad bg-bad-soft", good && "border-good bg-good-soft", framed && "outline-2 outline-offset-1 outline-foreground")}>{children}</span>
);

/** A tick is only ever a good reply, so a bad one that passes has a dash. */
export const NOT_STOPPED = <Key sign={<Sample><None /></Sample>}>not stopped</Key>;

/** "found" is a fail at the fault, "lucky" a fail for another thing, "none" is not stopped, and "same" passes with the same text. */
export type Cell = "found" | "lucky" | "fail" | "pass" | "none" | "unread" | "ask" | "same";
/** A list of cells from counts, in the order given. */
export const cells = (...groups: [Cell, number][]) => groups.flatMap(([cell, n]) => range(n).map(() => cell));

/** One square for each reply. */
export const Grid = ({ list, columns, className, step = 4, ms }: { list: Cell[]; columns: number; className?: string; step?: number; ms?: number }) => (
  <div className={cn("w-full", className)}>
    <Ticks
      list={list.map((c) => (c === "pass" || c === "same" ? true : c === "found" || c === "lucky" || c === "fail" ? false : null))}
      columns={columns} step={step} ms={ms} unsure
      framed={(i) => list[i] === "found"}
      icon={(i) => (list[i] === "lucky" ? LuckyIcon : list[i] === "unread" ? CantReadIcon : list[i] === "none" ? MinusIcon : list[i] === "same" ? EqualIcon : undefined)}
    />
  </div>
);
