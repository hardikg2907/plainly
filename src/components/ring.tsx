import { cn } from "@/lib/utils";

const R = 8.7, LENGTH = 2 * Math.PI * R;

/** A started thing: how much of it is finished. The text next to it says the same. */
export function Ring({ value, className }: { value: number; className?: string }) {
  return (
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" strokeWidth="2.6" className={cn("shrink-0 -rotate-90", className)}>
      <circle cx="10" cy="10" r={R} className="stroke-track" />
      <circle cx="10" cy="10" r={R} className="stroke-ring" strokeDasharray={`${LENGTH * value} ${LENGTH}`} />
    </svg>
  );
}
