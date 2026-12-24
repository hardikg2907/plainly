import type { ReactNode } from "react";
import { saveFailed, useSelect } from "@/lib/store";
import { cn } from "@/lib/utils";
import { GOAL } from "./logic";

/** A short line above the question, inside the page heading. */
export const Over = ({ children }: { children: ReactNode }) => <span className="mb-3 block font-sans text-[15px] leading-normal font-normal text-muted-foreground">{children}</span>;

export function Parts({ got, of }: { got: number; of: number }) {
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <span aria-hidden="true" className="flex gap-1">
        {Array.from({ length: of }, (_, i) => <span key={i} className={cn("size-2.5 rounded-full border-[1.5px] border-foreground", i < got && "bg-foreground")} />)}
      </span>
      {got} of {of} parts
    </span>
  );
}

export function ScoreBar({ score }: { score: number }) {
  return (
    <div aria-hidden="true" className="relative pb-10">
      <div className="h-2 rounded-full bg-border">
        <div className="h-full rounded-full bg-foreground" style={{ width: `${score}%` }} />
      </div>
      <div className="absolute -top-1.5 h-5 w-0.5 -translate-x-1/2 bg-foreground" style={{ left: `${GOAL}%` }} />
      <span className="absolute top-4 -translate-x-1/2 text-[14px] whitespace-nowrap text-muted-foreground" style={{ left: `${GOAL}%` }}>Goal {GOAL}</span>
    </div>
  );
}

export function SaveWarning() {
  return useSelect(() => saveFailed) ? (
    <p role="alert" className="border-l-4 border-bad bg-bad-soft px-4 py-3">
      Your browser did not save your last change. The storage may be full or blocked. Export your progress on the readiness page before you close this tab.
    </p>
  ) : null;
}
