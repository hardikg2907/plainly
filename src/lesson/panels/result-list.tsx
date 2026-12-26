import { CheckIcon } from "lucide-react";
import type { ReactNode } from "react";
import type { Method } from "@/lib/search";
import { cn } from "@/lib/utils";
import { METHOD } from "./parts";

export type Column = Method;
interface Row { page: string; name: ReactNode; place: number | string; end?: ReactNode }
/** A list of results. The right page has a tick and a soft ground, so it is found at a look. */
export function ResultList({ of, title, head, rows, right, ms = 0 }: { of?: Method; title?: string; head?: string; rows: Row[]; right?: string; ms?: number }) {
  return (
    <>
      {of ? <h3 className={cn("border-b-2 pb-[0.4em] font-semibold", METHOD[of].head, METHOD[of].text)}>{title ?? METHOD[of].name}</h3> : null}
      {head ? <p className="t-small flex justify-between gap-[0.6em] px-[0.5em] pt-[0.3em] text-muted-foreground"><span>Rank and page</span><span>{head}</span></p> : null}
      <ol>
        {rows.map((r, i) => {
          const ok = r.page === right;
          return (
            <li key={r.page} className={cn("sc-in flex items-baseline gap-[0.6em] border-b px-[0.5em] py-[0.5em] text-[max(var(--smallest),0.94em)]", ok && "bg-good-soft font-semibold")} style={{ "--d": `${ms + i * 110}ms` } as React.CSSProperties}>
              <span className="min-w-[1.3em] text-muted-foreground">{r.place}</span>
              <span className="flex-1">{r.name}{ok ? <><CheckIcon aria-hidden="true" strokeWidth={2.8} className="ml-[0.4em] inline size-[1.05em] align-[-0.12em] text-good" /><span className="sr-only"> (the right page)</span></> : null}</span>
              {r.end === undefined ? null : <span className="whitespace-nowrap">{r.end}</span>}
            </li>
          );
        })}
      </ol>
    </>
  );
}
