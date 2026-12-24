import type { CSSProperties, ReactNode } from "react";
import { data, titleOf } from "@/lib/search";
import { cn } from "@/lib/utils";
import { arrange } from "../logic";

/** The shapes of the lesson world. The same thing looks the same in every lesson. */
export const wait = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

export const Note = ({ children, className, ms }: { children: ReactNode; className?: string; ms?: number }) => (
  <p className={cn("text-[14px] leading-snug text-muted-foreground", ms !== undefined && "sc-fade", className)} style={ms === undefined ? undefined : wait(ms)}>{children}</p>
);

/** What a person asks. */
export const Ask = ({ children, className, small }: { children: ReactNode; className?: string; small?: boolean }) => (
  <p className={cn("w-fit rounded-[16px] rounded-br-sm bg-primary px-4 py-2 font-serif leading-snug text-primary-foreground", small ? "text-[16px]" : "text-[18px]", className)}>{children}</p>
);

/** What a model writes. */
export const Reply = ({ children, tone, className }: { children: ReactNode; tone?: "ok" | "bad"; className?: string }) => (
  <p className={cn("w-fit rounded-[16px] rounded-bl-sm border px-4 py-2 font-serif text-[16px] leading-snug", tone === "ok" ? "border-good bg-good-soft" : tone === "bad" ? "border-bad bg-bad-soft" : "bg-card", className)}>
    {tone ? <span className={cn("font-sans font-semibold", tone === "ok" ? "text-good" : "text-bad")}>{tone === "ok" ? "✓ " : "✕ "}</span> : null}{children}
  </p>
);

/** A help page, or one piece of it. */
export const Paper = ({ title, children, className, tag }: { title?: ReactNode; children?: ReactNode; className?: string; tag?: string }) => (
  <div className={cn("rounded-[8px] border bg-card px-3.5 py-2.5", className)}>
    {tag ? <p className="text-[13px] text-muted-foreground">{tag}</p> : null}
    {title ? <p className="text-[15px] leading-snug font-semibold">{title}</p> : null}
    {children ? <div className={cn("font-serif text-[16px] leading-snug", title && "mt-0.5")}>{children}</div> : null}
  </div>
);

/** A page seen from far away: its name and some lines. */
export const Mini = ({ title, on, className }: { title: string; on?: boolean; className?: string }) => (
  <div className={cn("rounded-[8px] border bg-card px-2.5 py-2", on && "border-[1.5px] border-foreground", className)}>
    <p className={cn("truncate text-[13.5px]", on ? "font-semibold" : "text-muted-foreground")}>{title}</p>
    <span aria-hidden="true" className="mt-1.5 block h-[3px] rounded-full bg-border" />
    <span aria-hidden="true" className="mt-1 block h-[3px] w-2/3 rounded-full bg-border" />
  </div>
);

/** A box from the diagram, seen from the inside. */
export const Frame = ({ name, children, className }: { name: string; children?: ReactNode; className?: string }) => (
  <div className={cn("rounded-[10px] border-[1.5px] border-foreground px-3 pt-2 pb-3", className)}>
    <p className="mb-2 text-[14px] font-medium">{name}</p>
    {children}
  </div>
);

/** Marks words that matter. The line under them shows it without colour. */
export const Mark = ({ children }: { children: ReactNode }) => <mark className="rounded-sm bg-accent px-0.5 font-semibold text-foreground underline decoration-2 underline-offset-2">{children}</mark>;

export interface Pile { key: string; label: string; tone?: "ok" | "bad" }
/**
 * Fifty runs, one dot for each. `states` lists the counts of every beat up to now, so each dot moves from its real old pile.
 */
export function Dots({ piles, states, per = 5, big, className }: { piles: Pile[]; states: Record<string, number>[]; per?: number; big?: boolean; className?: string }) {
  const at = arrange(states);
  const most = Math.max(...states.flatMap((s) => Object.values(s)));
  return (
    <ul className={cn("flex items-start justify-between gap-2 [--dot:10px]", big && "sm:[--dot:15px]", className)}>
      {piles.map((p) => {
        const ids = at[p.key] ?? [];
        return (
          <li key={p.key} className="flex min-w-0 flex-1 flex-col items-center text-center">
            <span aria-hidden="true" className="flex flex-wrap-reverse content-start gap-[3px]" style={{ width: `calc(${per} * (var(--dot) + 3px) - 3px)`, minHeight: `calc(${Math.ceil(most / per)} * (var(--dot) + 3px))` }}>
              {ids.map((n) => (
                <i key={n} data-flip={`dot-${n}`} data-wait={n * 12} style={wait(n * 24)}
                  className={cn("sc-drop size-[var(--dot)] rounded-full", p.tone === "ok" ? "bg-good" : p.tone === "bad" ? "bg-bad" : "bg-foreground")} />
              ))}
            </span>
            <span className="mt-1.5 w-full border-t-[1.5px] border-foreground pt-1 font-serif text-[22px] leading-none tabular-nums">{ids.length}</span>
            <span className={cn("mt-1 text-[14px] leading-tight", p.tone === "ok" ? "text-good" : p.tone === "bad" ? "text-bad" : "text-muted-foreground")}>
              {p.tone === "ok" ? "✓ " : p.tone === "bad" ? "✕ " : ""}{p.label}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** A length that grows from the left. `value` goes from 0 to 1. */
export const Bar = ({ value, className, ms = 0 }: { value: number; className?: string; ms?: number }) => (
  <span aria-hidden="true" className="block h-3 overflow-hidden rounded-full bg-muted">
    <span className={cn("sc-bar block h-full rounded-full bg-foreground", className)} style={{ width: `${100 * value}%`, ...wait(ms) }} />
  </span>
);

export const bodyOf = (id: string) => data.pages.find((p) => p.id === id)!.body;
export const nameOf = (id: string) => titleOf[id]!;
export const range = (n: number) => Array.from({ length: n }, (_, i) => i);
