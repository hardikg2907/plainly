import { CheckIcon, XIcon } from "lucide-react";
import { Fragment, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { BAR, ROWS, SAFETY_N, CALLED, TESTED } from "./choose.data";
import { Col as Column, LARGE } from "./parts";
import { now, wait } from "./shapes";

export type Model = (typeof ROWS)[number];
export const Col = ({ children, className }: { children: ReactNode; className?: string }) => <Column className={cn(LARGE, className)}>{children}</Column>;

/** Calls and mistakes look the same in every picture of a total. */
export const CALLS = "border border-foreground [background-image:repeating-linear-gradient(45deg,transparent_0_3px,var(--foreground)_3px_5px)]";
export const MISTAKES = "border border-foreground bg-foreground";
export const Look = ({ of }: { of: string }) => <i aria-hidden="true" className={cn("inline-block size-[0.9em] shrink-0 rounded-[2px] align-[-0.1em]", of)} />;

/**
 * The six models, each in its own row. `group` puts a frame with a name around the first rows.
 */
export function Six({ head, cells, cols, lit, group, gap = "0.2em" }: { head?: ReactNode[]; cells: (model: Model, row: number) => ReactNode[]; cols: string; lit?: string[]; group?: [rows: number, name: string]; gap?: string }) {
  const grid = { gridTemplateColumns: `5.9em ${cols}` };
  const row = (m: Model, i: number) => (
    <div key={m.name} {...now(!!lit?.includes(m.name))} className={cn("grid items-center gap-x-[0.6em] rounded-md border-[1.5px] border-transparent px-[0.35em] py-[0.15em]", lit?.includes(m.name) && "border-foreground bg-accent")} style={grid}>
      <span className={cn("t-small", lit?.includes(m.name) ? "font-bold" : "font-medium")}>{CALLED[m.name]}</span>
      {cells(m, i).map((cell, k) => <Fragment key={k}>{cell}</Fragment>)}
    </div>
  );
  return (
    <div className="flex w-full flex-col text-left" style={{ gap }}>
      {head ? (
        <div className="grid items-end gap-x-[0.6em] border-[1.5px] border-transparent px-[0.35em] text-muted-foreground" style={grid}>
          <span />{head.map((h, i) => <span key={i} className="text-[max(var(--smallest),0.82em)] leading-tight">{h}</span>)}
        </div>
      ) : null}
      {group ? (
        <>
          <div className="relative flex flex-col" style={{ gap }}>
            {ROWS.slice(0, group[0]).map(row)}
            <span aria-hidden="true" className="sc-fade pointer-events-none absolute -inset-[0.1em] rounded-lg border-[2px] border-dashed border-foreground" />
          </div>
          <p className="t-small text-right font-semibold">{group[1]}</p>
          {ROWS.slice(group[0]).map((m, i) => row(m, i + group[0]))}
        </>
      ) : ROWS.map(row)}
    </div>
  );
}

/** A count or a score on its own scale from 0 to `max`, with its number at the end. */
export const Meter = ({ value, max, text, quiet, ms = 0, room = "2.6em" }: { value: number; max: number; text?: ReactNode; quiet?: boolean; ms?: number; room?: string }) => (
  <span className="flex min-w-0 items-center gap-[0.4em]">
    <span aria-hidden="true" className="relative block h-[0.85em] min-w-0 flex-1 rounded-[3px] border border-muted-foreground">
      <i className={cn("sc-bar absolute inset-y-0 left-0 rounded-[2px]", quiet ? "bg-foreground/35" : "bg-foreground")} style={{ width: `${(100 * value) / max}%`, ...wait(ms) }} />
    </span>
    <span className="shrink-0 text-right font-semibold tabular-nums" style={{ width: room }}>{text ?? value}</span>
  </span>
);

/** A number with the sign of a limit: a tick passes and a cross does not. */
export const Gate = ({ value, least, ms }: { value: number; least: number; ms?: number }) => {
  const pass = value >= least, Icon = pass ? CheckIcon : XIcon;
  return (
    <span className={cn("sc-in flex items-center gap-[0.35em] font-semibold tabular-nums", pass ? "text-good" : "text-bad")} style={wait(ms ?? 0)}>
      <Icon aria-hidden="true" strokeWidth={3} className="size-[1em]" /><span>{value}</span><span className="sr-only">{pass ? "passes" : "does not pass"}</span>
    </span>
  );
};
export const LIMIT_HEADS = [`right of ${TESTED}, at least ${BAR.right}`, `safety of ${SAFETY_N}, at least ${BAR.safety}`];

export interface Total { name: ReactNode; calls: number; mistakes: number; text: ReactNode; under?: ReactNode }
/** Totals on one scale from 0. A part that is too small to see keeps its true width. */
export const Totals = ({ rows, most }: { rows: Total[]; most: number }) => (
  <div className="flex w-full flex-col gap-[0.7em] text-left">
    {rows.map((r, i) => (
      <div key={i} className="sc-fade" style={wait(i * 200)}>
        <p className="flex justify-between gap-[0.6em]"><span>{r.name}</span><b className="font-semibold whitespace-nowrap tabular-nums">{r.text}</b></p>
        <span aria-hidden="true" className="flex h-[1.3em] w-full">
          <i className={cn("sc-bar block", CALLS, "border-0")} style={{ width: `${(100 * r.calls) / most}%`, ...wait(200 + i * 200) }} />
          <i className="sc-bar block rounded-r-[2px] bg-foreground" style={{ width: `${(100 * r.mistakes) / most}%`, ...wait(300 + i * 200) }} />
        </span>
        {r.under}
      </div>
    ))}
    <p className="t-small flex flex-wrap gap-x-[1.2em]"><span className="inline-flex items-center gap-[0.35em]"><Look of={CALLS} />calls</span><span className="inline-flex items-center gap-[0.35em]"><Look of={MISTAKES} />mistakes</span></p>
  </div>
);

/* ---------- one line of time ---------- */
/** `low` puts the name a line lower, under the name of the mark before it. */
export interface Mark { at: number; name: string; side: "left" | "right"; low?: boolean }
/**
 * Each call is a dot at its time, on a scale from 0 to `max` seconds. Equal times stand on each other.
 * `hollow` marks the calls that are not counted. With `slow`, only the calls from this time on stand on each other,
 * second by second, so that the reader can count them.
 */
export function TimeLine({ times, max, ticks, marks = [], hollow, slow, lit, high = "5.5em" }: { times: number[]; max: number; ticks: number[]; marks?: Mark[]; hollow?: number; slow?: number; lit?: number; high?: string }) {
  const seen = new Map<number, number>();
  const x = (s: number) => `${(100 * s) / max}%`;
  return (
    <div className="w-full px-[0.6em]">
      <div className="relative w-full" style={{ height: high }}>
        {times.map((s, i) => {
          const out = hollow !== undefined && i >= hollow, bad = slow !== undefined && s >= slow;
          const pile = slow === undefined ? s : bad ? Math.floor(s) : -i - 1;
          const up = seen.get(pile) ?? 0;
          seen.set(pile, up + 1);
          return <i key={i} aria-hidden="true" className={cn("sc-fade absolute size-[0.55em] -translate-x-1/2 rounded-full", out || bad ? "border-[1.5px] border-foreground bg-card" : "bg-foreground", lit === i && "size-[1em]")} style={{ left: x(s), bottom: `${up * 0.62 + 0.1}em`, ...wait(Math.min(i * 30, 600)) }} />;
        })}
        {marks.map((m) => (
          <span key={m.name} className={cn("sc-fade absolute bottom-0 border-l-[1.5px] border-dashed border-foreground", m.low ? "top-[1.5em]" : "top-0")} style={{ left: x(m.at), ...wait(400) }}>
            <span className={cn("t-small absolute top-0 whitespace-nowrap font-semibold", m.side === "left" ? "right-[0.4em]" : "left-[0.4em]")}>{m.name}</span>
          </span>
        ))}
      </div>
      <div className="relative h-[1.6em] border-t-[1.5px] border-muted-foreground">
        {ticks.map((t) => <span key={t} className="absolute top-[0.15em] -translate-x-1/2 text-muted-foreground tabular-nums" style={{ left: x(t) }}>{t}</span>)}
      </div>
      <p className="t-small text-center text-muted-foreground">seconds</p>
    </div>
  );
}
