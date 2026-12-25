import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

const R = 8.7, LENGTH = 2 * Math.PI * R;

/** A started thing: how much of it is finished. The text next to it says the same. */
export function Ring({ value, before, className }: { value: number; /** Fills from here, once. */ before?: number; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" strokeWidth="2.6" className={cn("size-5 shrink-0 -rotate-90", className)}>
      <circle cx="10" cy="10" r={R} className="stroke-track" />
      <circle cx="10" cy="10" r={R} className={cn("stroke-ring", before !== undefined && "new-ring")} style={before === undefined ? undefined : { "--before": LENGTH * before } as CSSProperties} strokeDasharray={`${LENGTH * value} ${LENGTH}`} />
    </svg>
  );
}
