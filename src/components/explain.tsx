import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** A number or a sign that says what it means on hover, on focus and on a tap. */
export const Explain = ({ text, side, className, children }: { text: string; side?: "top"; className?: string; children: ReactNode }) => (
  <button type="button" data-tip={text} data-tip-side={side} data-explain="" aria-description={text} className={cn("cursor-help rounded-md text-left", className)}>{children}</button>
);

/** The word that has an explanation, with the same line under it as a word of the course. */
export const Term = ({ children }: { children: ReactNode }) => <span className="underline decoration-dotted underline-offset-4">{children}</span>;

export const MEANS = {
  finished: "Lessons that you have done to the end, with the three cases. The second number counts the lessons that are written.",
  remembered: "Questions with all three cases right on the last day when they came back. The number can fall when a question goes wrong later.",
  days: "Days with some study, one after another. Only a missed planned day ends them, and you choose those days in the settings.",
};
