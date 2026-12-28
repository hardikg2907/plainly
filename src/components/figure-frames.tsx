import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

// The frames of the drawings, and the looks that they share.
/** The marked part of a small drawing. Everything else is drawn in the text colour. */
export const mark = "fill-figure-soft stroke-primary-ink";
export const line = "stroke-hero-mark";
export const box = "fill-hero-mark/18 stroke-hero-mark";
export const soft = { opacity: 0.7 };
export const dots = { strokeDasharray: "3 4", opacity: 0.8 };

/** A drawing on a grid of 48 by 48, for lists. The title stands next to it, so it needs no name of its own. */
export function SmallFrame({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round" className={cn("size-11 shrink-0", className)}>
      {children}
    </svg>
  );
}

/** The same idea with more detail, on 330 by 184, for the blue panel of the next step. Thin lines, and one marked part. */
export function LargeFrame({ viewBox = "0 0 330 184", className, children }: { viewBox?: string; className?: string; children: ReactNode }) {
  return (
    <svg aria-hidden="true" viewBox={viewBox} fill="none" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={cn("h-46 w-82.5 shrink-0 stroke-hero-line", className)}>
      {children}
    </svg>
  );
}
