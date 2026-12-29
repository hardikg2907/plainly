import { CheckIcon, CircleHelpIcon, MessageSquareIcon, MinusIcon, XIcon } from "lucide-react";
import type { ComponentType, CSSProperties, ReactNode, SVGProps } from "react";
import type { NodeId } from "@/content/types";
import { cn } from "@/lib/utils";
import { arrange } from "../logic";
import { ICONS } from "../pipe";
import { NAMES } from "../pipe-layout";
import { titleOf } from "../titles.data";

/** The shapes of the lesson world. The same thing looks the same in every lesson. Sizes are in em, so a picture grows with its room. */
export const wait = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

/** Marks what a beat is about. On a phone, this part scrolls into view. */
export const now = (on: boolean) => ({ "data-now": on ? "" : undefined });

/** The one title of a picture. */
export const Title = ({ children, className, ms }: { children: ReactNode; className?: string; ms?: number }) => (
  <h3 className={cn("t-title", ms !== undefined && "sc-fade", className)} style={ms === undefined ? undefined : wait(ms)}>{children}</h3>
);

export const Note = ({ children, className, ms }: { children: ReactNode; className?: string; ms?: number }) => (
  <p className={cn("t-small text-pretty text-muted-foreground", ms !== undefined && "sc-fade", className)} style={ms === undefined ? undefined : wait(ms)}>{children}</p>
);

/** A formula as MathML, such as `<mfrac>` with two `<mi>`. A screen reader gets `say`, because few of them read MathML well. */
export const Formula = ({ say, children, className, ms }: { say: string; children: ReactNode; className?: string; ms?: number }) => (
  <div className={cn("overflow-x-auto text-[1.5em] leading-normal", ms !== undefined && "sc-fade", className)} style={ms === undefined ? undefined : wait(ms)}>
    <span className="sr-only">{say}</span>
    <math aria-hidden="true" display="block">{children}</math>
  </div>
);

export type Good = "ok" | "bad";
/** Right or wrong, as a sign and a word. The words, and not the sign, stand on the line of the text around it. */
export const Say = ({ tone, children, className, ms }: { tone: Good; children: ReactNode; className?: string; ms?: number }) => {
  const Icon = tone === "ok" ? CheckIcon : XIcon;
  return (
    <span className={cn("inline-flex items-start gap-[0.4em] font-semibold", tone === "ok" ? "text-good" : "text-bad", ms !== undefined && "sc-in", className)} style={ms === undefined ? undefined : wait(ms)}>
      <Icon aria-hidden="true" strokeWidth={2.6} className="mt-[0.18em] size-[1.05em] shrink-0" /><span className="self-baseline">{children}</span>
    </span>
  );
};

/** What a person asks. It has the icon of the box "Question". */
export const Ask = ({ children, className }: { children: ReactNode; className?: string }) => (
  <p className={cn("flex w-fit items-start gap-[0.6em] rounded-xl rounded-bl-[0.1875rem] border border-control-border bg-card px-[0.9em] py-[0.55em] font-medium", className)}>
    <MessageSquareIcon aria-hidden="true" strokeWidth={1.8} className="mt-[0.16em] size-[1.1em] shrink-0 text-muted-foreground" /><span>{children}</span>
  </p>
);

/** What a model writes. */
export const Reply = ({ children, tone, className }: { children: ReactNode; tone?: Good; className?: string }) => (
  <p className={cn("w-fit rounded-xl rounded-br-[0.1875rem] border px-[0.9em] py-[0.55em]", tone === "ok" ? "border-good bg-good-soft" : tone === "bad" ? "border-bad bg-bad-soft" : "bg-card", className)}>{children}</p>
);

/** A help page, or one piece of it. */
export const Paper = ({ title, children, className, tag }: { title?: ReactNode; children?: ReactNode; className?: string; tag?: string }) => (
  <div className={cn("rounded-lg border bg-card px-[0.95em] py-[0.75em]", className)}>
    {tag ? <p className="t-small text-muted-foreground">{tag}</p> : null}
    {title ? <p className="font-semibold">{title}</p> : null}
    {children ? <div className={cn((title || tag) && "mt-[0.2em]")}>{children}</div> : null}
  </div>
);

/** A page seen from far away: its name and some lines. */
export const Mini = ({ title, on, className }: { title: string; on?: boolean; className?: string }) => (
  <div className={cn("rounded-lg border bg-card px-[0.7em] py-[0.6em]", on && "border-foreground", className)}>
    <p className={cn("t-small truncate", on ? "font-semibold" : "text-muted-foreground")}>{title}</p>
    <span aria-hidden="true" className="mt-[0.45em] block h-[0.1875rem] rounded-full bg-track" />
    <span aria-hidden="true" className="mt-[0.3em] block h-[0.1875rem] w-2/3 rounded-full bg-track" />
  </div>
);

/** A box from the diagram, seen from the inside. It has the same icon and the same name. */
export const Frame = ({ id, name, children, className }: { id?: NodeId; name?: string; children?: ReactNode; className?: string }) => {
  const Icon = id && ICONS[id];
  return (
    <div className={cn("rounded-lg border-[1.5px] border-muted-foreground px-[0.95em] pt-[0.65em] pb-[0.95em]", className)}>
      <p className="mb-[0.6em] flex items-center gap-[0.45em] font-semibold">{Icon ? <Icon aria-hidden="true" strokeWidth={1.8} className="size-[1.15em]" /> : null}{name ?? NAMES[id!]}</p>
      {children}
    </div>
  );
};

/** Marks words that matter. The line under them shows it without colour. */
export const Mark = ({ children }: { children: ReactNode }) => <mark className="rounded-[0.1875rem] bg-accent px-[0.15em] font-semibold text-foreground underline decoration-2 underline-offset-[0.2em]">{children}</mark>;

/** Right, wrong or neither (null) in a row of small boxes, one for each question. */
export const Ticks = ({ list, columns, ms = 0, step = 35, unsure, framed, icon }: { list: (boolean | null)[]; columns: number; ms?: number; step?: number; /** An empty place could be either. */ unsure?: boolean; framed?: (i: number) => boolean; /** Another sign for one place, or null for no sign. */ icon?: (i: number) => ComponentType<SVGProps<SVGSVGElement>> | null | undefined }) => (
  <span aria-hidden="true" className="grid gap-[0.28em]" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
    {list.map((ok, i) => {
      const own = icon?.(i);
      const Icon = own !== undefined ? own : ok === null ? (unsure ? CircleHelpIcon : MinusIcon) : ok ? CheckIcon : XIcon;
      return <i key={i} className={cn("sc-in grid h-[1.7em] place-items-center rounded-[0.25rem] border", ok === null ? "bg-card text-muted-foreground" : ok ? "border-good bg-good-soft text-good" : "border-bad bg-bad-soft text-bad", framed?.(i) && "outline-2 outline-offset-1 outline-foreground")} style={wait(ms + i * step)}>{Icon ? <Icon strokeWidth={3} className="size-[0.85em] max-w-full" /> : null}</i>;
    })}
  </span>
);

export interface BarRow {
  label: ReactNode;
  /** The length, from 0 to 1. */
  value: number;
  /** Stands at the end of the bar. */
  text: ReactNode;
  /** The colour of the bar. */
  tone?: "ink" | "quiet" | "bad" | "meaning" | "keyword";
  strong?: boolean;
  id?: string;
  /** A pattern instead of the tone, where the look of a bar says what it counts. */
  fill?: CSSProperties;
}
const BAR = { ink: "bg-foreground", quiet: "bg-foreground/35", bad: "bg-bad", meaning: "bg-meaning", keyword: "bg-keyword" };
/**
 * Bars with the name at the left and the value at the end. `label` is the width of the names, and `room` keeps space for the longest value.
 * With `track` a frame of one fixed length stands for the whole, so equal shares look equal in two pictures. On a phone the name stands above it,
 * and `"beside"` keeps short names next to it, so that many rows fit.
 * With `glide` a length is a scale of the full bar, so it moves when the value changes. A very short bar would look blurred that way.
 */
export function Bars({ rows, label = "6.5em", room = "4em", ms = 0, step = 250, thick = "1.9em", gap = "1.1em", glide, track, children }: { rows: BarRow[]; track?: boolean | "beside"; label?: string; room?: string; ms?: number; step?: number; thick?: string; gap?: string; glide?: boolean; children?: ReactNode }) {
  return (
    <div className="relative" style={{ "--label": label, "--room": room } as CSSProperties}>
      <ul className="flex flex-col" style={{ gap }}>
        {rows.map((r, i) => (track ? (
          <li key={r.id ?? i} className={cn("sc-in grid items-center gap-x-[1em] gap-y-[0.1em] min-[900px]:grid-cols-[var(--label)_auto]", track === "beside" && "grid-cols-[var(--label)_auto]")} style={wait(ms + i * step)}>
            <span className={cn("font-medium", r.strong && "font-semibold")}>{r.label}</span>
            <span className="flex items-center gap-[0.7em]">
              <span className="relative block w-[12em] shrink-0 rounded-[3px] border border-muted-foreground" style={{ height: thick }}>
                <span aria-hidden="true" className={cn("sc-bar absolute inset-y-0 left-0 min-w-[0.1875rem] rounded-[2px]", r.fill ? "border border-foreground" : BAR[r.tone ?? "ink"])} style={{ width: `${100 * r.value}%`, ...r.fill, ...wait(ms + i * step + 100) }} />
              </span>
              <b className="sc-fade font-semibold whitespace-nowrap" style={wait(ms + i * step + 350)}>{r.text}</b>
            </span>
          </li>
        ) : (
          <li key={r.id ?? i} className="sc-in grid grid-cols-[var(--label)_1fr] items-center gap-[1em]" style={wait(ms + i * step)}>
            <span className={cn("font-medium", r.strong && "font-semibold")}>{r.label}</span>
            <span className="relative block" style={{ height: thick, marginRight: "var(--room)" }}>
              <span aria-hidden="true" className={cn("sc-bar absolute inset-y-0 left-0 min-w-[0.1875rem] rounded-[2px]", glide && "sc-soft", r.fill ? "border border-foreground" : BAR[r.tone ?? "ink"])} style={{ width: glide ? "100%" : `${100 * r.value}%`, transform: glide ? `scaleX(${r.value})` : undefined, ...r.fill, ...wait(ms + i * step + 100) }} />
              <span className="absolute inset-y-0 flex items-center" style={{ left: `calc(${100 * r.value}% + 0.7em)` }}>
                <b data-flip={r.id ? `v-${r.id}` : undefined} className={cn("sc-fade font-semibold whitespace-nowrap", r.tone === "bad" && "text-bad")} style={wait(ms + i * step + 350)}>{r.text}</b>
              </span>
            </span>
          </li>
        )))}
      </ul>
      {children}
    </div>
  );
}

export interface Pile { key: string; label: ReactNode; tone?: Good }
/**
 * Fifty runs, one dot for each. `states` lists the counts of every beat up to now, so each dot moves from its real old pile.
 */
export function Dots({ piles, states, per = 5, big, className }: { piles: Pile[]; states: Record<string, number>[]; per?: number; big?: boolean; className?: string }) {
  const at = arrange(states);
  const most = Math.max(...states.flatMap((s) => Object.values(s)));
  return (
    <ul style={{ "--fit": `calc((100cqw - ${0.6 * (piles.length - 1)}em) / ${piles.length * per} - 0.25em)` } as React.CSSProperties}
      className={cn("flex items-start justify-between gap-[0.6em]", big ? "[--size:0.92em]" : "[--size:0.68em]", "[--dot:min(var(--size),var(--fit))]", className)}>
      {piles.map((p) => {
        const ids = at[p.key] ?? [];
        return (
          <li key={p.key} className="flex min-w-0 flex-1 flex-col items-center text-center">
            <span aria-hidden="true" className="flex flex-wrap-reverse content-start gap-[0.2em]" style={{ width: `calc(${per} * (var(--dot) + 0.2em) - 0.2em + 1px)`, minHeight: `calc(${Math.ceil(most / per)} * (var(--dot) + 0.2em))` }}>
              {ids.map((n) => (
                <i key={n} data-flip={`dot-${n}`} data-wait={n * 12} style={wait(n * 24)}
                  className={cn("sc-drop size-[var(--dot)] rounded-full", p.tone === "ok" ? "bg-good" : p.tone === "bad" ? "bg-bad" : "bg-foreground")} />
              ))}
            </span>
            <span className="mt-[0.4em] w-full border-t-[1.5px] border-muted-foreground pt-[0.3em] text-[1.45em] leading-none font-semibold">{ids.length}</span>
            {p.tone ? <Say tone={p.tone} className="t-small mt-[0.4em] gap-[0.2em] text-left">{p.label}</Say> : <span className="t-small mt-[0.4em] text-muted-foreground">{p.label}</span>}
          </li>
        );
      })}
    </ul>
  );
}

export const nameOf = (id: string) => titleOf[id]!;
export const range = (n: number) => Array.from({ length: n }, (_, i) => i);
