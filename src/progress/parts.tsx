import type { ReactNode } from "react";
import { saveFailed, useSelect } from "@/lib/store";
import { cn } from "@/lib/utils";

/** A short line above the question, inside the page heading. */
export const Over = ({ children }: { children: ReactNode }) => <span className="type-body mb-2 block tracking-normal text-muted-foreground">{children}</span>;

export function Right({ got, of }: { got: number; of: number }) {
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <span aria-hidden="true" className="flex gap-1">
        {Array.from({ length: of }, (_, i) => <span key={i} className={cn("size-2.5 rounded-full border-[1.5px]", i < got ? "border-foreground bg-foreground" : "border-control-border")} />)}
      </span>
      {got} of {of} right
    </span>
  );
}

export function SaveWarning() {
  return useSelect(() => saveFailed) ? (
    <p role="alert" className="rounded-[0.625rem] border border-bad bg-bad-soft px-4 py-3">
      Your browser did not save your last change. The storage may be full or blocked. Export your progress on the Progress page before you close this tab.
    </p>
  ) : null;
}
