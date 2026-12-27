import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { wait } from "./shapes";
import { Tok } from "./tokens";

// A vector and attention have this form in every lesson that shows them.
/** The number that a full square stands for. */
const HIGHEST = 4;

/** A square is one number, and a stronger square is a larger number. Without numbers, the squares are empty. */
export const Vec = ({ of, on, small, className }: { of?: number[]; on?: boolean; small?: boolean; className?: string }) => (
  <span role="img" aria-label="vector" className={cn("inline-flex gap-[0.1em] rounded-[0.3em] border bg-card p-[0.15em]", on && "border-[1.5px] border-foreground", !of && "border-dashed", className)}>
    {[0, 1, 2, 3].map((i) => <i key={i} className={cn("block rounded-[0.1em]", small ? "size-[0.45em]" : "size-[0.8em]", of ? "bg-foreground" : "border border-muted-foreground")} style={of ? { opacity: 0.07 + (0.83 * Math.min(Math.max(of[i]!, 0), HIGHEST)) / HIGHEST } : undefined} />)}
  </span>
);
/** How thick a line is for a weight from 0 to 1. */
export const thick = (weight: number) => 1 + 10 * weight;

export interface FanItem { t: string; line?: number; label?: ReactNode; under?: ReactNode; quiet?: boolean; on?: boolean }
/**
 * A message with one line from each token to what takes from it. The target stands under its own token, so a line to the right
 * is a look back. A width of 0 draws no line.
 */
export function Fan({ items, to, target, tall = "3.2em", className, delay = 0 }: { items: FanItem[]; to: number; target?: ReactNode; tall?: string; className?: string; delay?: number }) {
  const n = items.length, x = (i: number) => (100 * (i + 0.5)) / n;
  return (
    <div className={cn("w-full", className)}>
      <div className="grid items-start" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
        {items.map((item) => (
          <div key={item.t} className="flex flex-col items-center gap-[0.2em] text-center">
            <Tok t={item.t} on={item.on} quiet={item.quiet} />
            {item.under}
            {item.label === undefined ? null : <span className="t-small font-semibold whitespace-nowrap tabular-nums">{item.label}</span>}
          </div>
        ))}
      </div>
      <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="block w-full" style={{ height: tall }}>
        {items.map((item, i) => (item.line ? <line key={item.t} x1={x(i)} y1={2} x2={x(to)} y2={98} vectorEffect="non-scaling-stroke" strokeWidth={item.line * 0.7} strokeLinecap="round" className="sc-fade stroke-foreground" style={wait(delay + i * 90)} /> : null))}
      </svg>
      <div className="grid" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
        <div className="flex min-w-0 flex-col items-center gap-[0.2em] text-center" style={{ gridColumnStart: to + 1 }}>{target}</div>
      </div>
    </div>
  );
}
