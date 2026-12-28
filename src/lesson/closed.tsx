import { ChevronRightIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** A section that opens on a press. The arrow turns, so it looks like something to open. One can stand inside another, so the arrow looks only at its own. */
export const Closed = ({ title, children, quiet }: { title: ReactNode; children: ReactNode; quiet?: boolean }) => (
  <details className="border-b">
    <summary className={cn("flex list-none items-center gap-3 rounded-md py-4 hover:text-primary-ink [&::-webkit-details-marker]:hidden", quiet ? "type-label text-muted-foreground" : "type-row")}>
      <ChevronRightIcon aria-hidden="true" className="size-5 shrink-0 text-muted-foreground transition-transform duration-150 [[open]>summary>&]:rotate-90" />
      <span>{title}</span>
    </summary>
    <div className="pb-6 pl-8 max-[599px]:pl-0">{children}</div>
  </details>
);
