import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { range, wait } from "./shapes";

// What the first picture of the lesson on agent loops needs. It is a file of its own, so the first screen loads no more than that.
export const OFF = "thinking off, temperature 0";

/** One square for each request, over the number of steps. A line stands after the step that it names, and `own` is a run with a name. */
export const StepChart = ({ counts, open, lit, lines = [], own, tall }: { counts: Record<string, number>; open?: number; own?: { at: number; name: string }; lit?: boolean; lines?: { after: number; name: string; solid?: boolean }[]; tall: number }) => {
  const column = (n: number, on?: boolean) => <span className="flex flex-col-reverse items-center gap-[0.12em]">{range(n).map((i) => <i key={i} className={cn("sc-in block size-[0.72em] rounded-[0.12em] border-[1.5px] border-foreground", on ? "bg-foreground" : "bg-foreground/45")} style={wait(i * 25)} />)}</span>;
  return (
    <div className="w-full">
      <div aria-hidden="true" className="relative grid grid-cols-11 items-end border-b-[1.5px] border-foreground pb-[0.15em]" style={{ height: `${tall * 0.84 + (lines.length ? 1.6 : 0)}em` }}>
        {range(10).map((i) => <span key={i}>{own?.at === i + 1 ? <b className="t-small block font-semibold">{own.name}</b> : null}{column(counts[i + 1] ?? 0, !lit || own?.at === i + 1)}</span>)}
        <span>{open ? column(open, true) : null}</span>
        {lines.map((l) => <span key={l.after} className={cn("sc-fade absolute top-0 bottom-0 border-l-2 border-foreground", !l.solid && "border-dashed")} style={{ left: `${(100 * l.after) / 11}%` }}><b className={cn("t-small absolute top-0 font-semibold whitespace-nowrap", l.solid ? "right-[0.35em]" : "left-[0.35em]")}>{l.name}</b></span>)}
      </div>
      <div className="t-small grid grid-cols-11 pt-[0.15em]">{range(10).map((i) => <span key={i}>{i + 1}</span>)}<span>{open ? "?" : ""}</span></div>
    </div>
  );
};

/** A thing that is missing, or not known. */
export const Dashed = ({ children, className, ms }: { children: ReactNode; className?: string; ms?: number }) => <p className={cn("rounded-md border-[1.5px] border-dashed border-foreground px-[0.7em] py-[0.25em] font-semibold", ms !== undefined && "sc-in", className)} style={ms === undefined ? undefined : wait(ms)}>{children}</p>;
