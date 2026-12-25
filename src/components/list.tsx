import { ChevronRightIcon, CircleCheckIcon, CircleDashedIcon, ClockIcon, ContrastIcon, RotateCcwIcon } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { Link } from "@/components/link";
import { Ring } from "@/components/ring";
import { cn } from "@/lib/utils";

/** `value` goes from 0 to 1 and is only read for a started row. "idea" is a lesson whose first half is done. */
export type RowState = "finished" | "back" | "next" | "open" | "started" | "idea";
const SAY: Record<RowState, string> = { finished: "Finished", back: "", next: "", open: "Not started", started: "Started", idea: "" };

function StateIcon({ state, value = 0, fresh }: { state: RowState; value?: number; fresh?: boolean }) {
  if (state === "finished") return <CircleCheckIcon aria-hidden="true" className={cn("size-[1.375rem] text-good", fresh && "new-check")} />;
  if (state === "back") return <RotateCcwIcon aria-hidden="true" className="size-[1.3125rem] text-primary-ink" />;
  if (state === "next") return <ChevronRightIcon aria-hidden="true" className="size-[1.375rem] text-primary-ink" strokeWidth={2.2} />;
  if (state === "idea") return <ContrastIcon aria-hidden="true" className="size-[1.375rem] text-primary-ink" />;
  if (state === "started") return <Ring value={value} />;
  return <CircleDashedIcon aria-hidden="true" className="size-[1.375rem] text-muted-foreground opacity-60" />;
}

export const Minutes = ({ children, className }: { children: ReactNode; className?: string }) => (
  <span className={cn("flex items-center gap-1.5 font-normal text-muted-foreground", className)}><ClockIcon aria-hidden="true" className="size-4 shrink-0" />{children}</span>
);

export const List = ({ className, ...props }: ComponentProps<"ul">) => <ul className={cn("divide-y overflow-hidden rounded-[0.625rem] border", className)} {...props} />;

interface Props {
  /** Without an address the row only informs, as in a planned chapter. */
  to?: string;
  art: ReactNode;
  title: string;
  line: string;
  /** A second line, such as the question that a planned lesson answers. */
  more?: string;
  /** The short text at the right: a time or a state. */
  note?: ReactNode;
  /** The note names something to do now. */
  strong?: boolean;
  state: RowState;
  value?: number;
  /** Finished since the last visit, so its check mark draws itself once. */
  fresh?: boolean;
  /** The place of the reader. */
  here?: boolean;
  /** Not reached yet, so it steps back. */
  later?: boolean;
  onPoint?: () => void;
}

const row = "grid min-h-[4.125rem] grid-cols-[2.75rem_minmax(0,1fr)_1.625rem] items-center gap-x-3.5 px-4 py-2.5 min-[700px]:grid-cols-[2.75rem_minmax(0,1fr)_auto_1.625rem] min-[700px]:py-1.5";

/** One lesson, drill or project. The whole row is the link. */
export function Row({ to, art, title, line, more, note, strong, state, value, fresh, here, later, onPoint }: Props) {
  const inside = (
    <>
      <span aria-hidden="true" className={cn("row-span-2 grid place-items-center text-foreground min-[700px]:row-span-1", later && "opacity-50")}>{art}</span>
      <span className="min-w-0">
        <span className={cn("type-row block", later && "font-medium")}>{title}</span>
        <span className="type-label block text-muted-foreground">{line}</span>
        {more ? <span className="type-label mt-1 block">{more}</span> : null}
      </span>
      <span className={cn("type-label col-start-2 flex flex-wrap items-center gap-x-4 max-[699px]:mt-1 min-[700px]:col-start-auto min-[700px]:justify-end", strong ? "font-semibold text-primary-ink" : "text-muted-foreground")}>{note}</span>
      <span className="col-start-3 row-span-2 row-start-1 grid place-items-center min-[700px]:col-start-auto min-[700px]:row-span-1 min-[700px]:row-start-auto">
        <StateIcon state={state} value={value} fresh={fresh} />
        {SAY[state] ? <span className="sr-only">{SAY[state]}</span> : null}
      </span>
    </>
  );
  return (
    <li>
      {to ? (
        <Link to={to} onMouseEnter={onPoint} aria-current={here ? "step" : undefined} className={cn(row, "press transition-colors focus-visible:-outline-offset-2", here ? "bg-primary-soft" : "hover:bg-muted")}>{inside}</Link>
      ) : <div className={row}>{inside}</div>}
    </li>
  );
}
