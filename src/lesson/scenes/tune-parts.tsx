import { LockIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Col as Column, LARGE } from "./parts";
import { now, range, wait } from "./shapes";

export const n = (x: number) => x.toLocaleString("en-US");
export const Col = ({ children, className }: { children: ReactNode; className?: string }) => <Column className={cn(LARGE, className)}>{children}</Column>;
export const Small = ({ children, className, ms }: { children: ReactNode; className?: string; ms?: number }) => <p className={cn("t-small text-muted-foreground", ms !== undefined && "sc-fade", className)} style={ms === undefined ? undefined : wait(ms)}>{children}</p>;

/* ---------- three runs ---------- */
/** A run keeps its place, left to right, and its mark in every picture. */
export const RunMark = ({ run, className }: { run: number; className?: string }) => (
  <svg aria-hidden="true" viewBox="0 0 10 10" className={cn("block size-[0.75em] shrink-0 fill-current", className)}>
    {run === 0 ? <circle cx="5" cy="5" r="4.6" /> : run === 1 ? <rect x="0.8" y="0.8" width="8.4" height="8.4" /> : <path d="M5 0.2 10 9.4H0Z" />}
  </svg>
);
export const RunKey = ({ className }: { className?: string }) => (
  <p className={cn("t-small flex justify-center gap-x-[1.2em] text-muted-foreground", className)}>
    {range(3).map((i) => <span key={i} className="inline-flex items-center gap-[0.35em]"><RunMark run={i} className="text-foreground" />run {i + 1}</span>)}
  </p>
);

export interface Column3 {
  name: ReactNode;
  /** One count for each run. Without it, the place stays empty. */
  values?: number[];
  lit?: boolean;
  /** The numbers stand at the marks, unless this is false. */
  numbers?: boolean;
}
/** Counts of three runs on one scale from 0. Each column has its three runs side by side. `line` joins one value of each column. */
export function Runs({ of, cols, limit, line, high = "9em", title, foot }: { of: number; cols: Column3[]; limit?: number; line?: number[]; high?: string; title?: ReactNode; foot?: ReactNode }) {
  const at = (v: number) => `${(100 * v) / of}%`;
  return (
    <div className="w-full">
      {title ? <p className="t-small mb-[2.7em] text-muted-foreground">{title}</p> : null}
      <div className="flex gap-[0.35em]">
        <div className="t-small relative w-[2.1em] shrink-0 text-right text-muted-foreground tabular-nums" style={{ height: high }}>
          <span className="absolute top-0 right-0 -translate-y-1/2">{of}</span>
          <span className="absolute right-0 bottom-0 translate-y-1/2">0</span>
        </div>
        <div className="relative flex min-w-0 flex-1 border-b-[1.5px] border-l-[1.5px] border-muted-foreground" style={{ height: high }}>
          {cols.map((c, k) => (
            <div key={k} className="relative min-w-0 flex-1" {...now(!!c.lit)}>
              {/* the frame reaches above the chart, so that a number at the top does not touch it */}
              {c.lit ? <span aria-hidden="true" className="absolute inset-x-0 -top-[1.8em] bottom-0 rounded-t-md border-x-[1.5px] border-t-[1.5px] border-foreground bg-accent" /> : null}
            </div>
          ))}
          {limit === undefined ? null : <span aria-hidden="true" className="absolute inset-x-0 border-t-[2px] border-dashed border-foreground" style={{ bottom: at(limit) }} />}
          {line ? (
            <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
              <polyline points={line.map((v, k) => `${(100 * (k + 0.5)) / line.length},${100 - (100 * v) / of}`).join(" ")} fill="none" vectorEffect="non-scaling-stroke" strokeWidth="1.5" className="sc-fade stroke-muted-foreground" style={wait(600)} />
            </svg>
          ) : null}
          <div className="absolute inset-0 flex">
            {cols.map((c, k) => (
              <div key={k} className="relative min-w-0 flex-1">
                {c.values?.map((v, i) => (
                  <span key={i} className="sc-fade absolute flex -translate-x-1/2 translate-y-1/2 justify-center" style={{ left: `${((2 * i + 1) * 100) / 6}%`, bottom: at(v), ...wait(150 + i * 150) }}>
                    <RunMark run={i} />
                    {c.numbers === false ? null : <b className={cn("t-small absolute font-semibold tabular-nums", limit !== undefined && v < limit ? "top-full" : "bottom-full")}>{v}</b>}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="t-small mt-[0.6em] flex pl-[2.6em] text-center leading-tight">{cols.map((c, k) => <div key={k} className={cn("min-w-0 flex-1 px-[0.15em]", c.lit && "font-semibold")}>{c.name}</div>)}</div>
      {foot}
    </div>
  );
}
/** The key of a limit line. */
export const LimitKey = ({ at }: { at: ReactNode }) => <p className="t-small flex items-center justify-center gap-[0.4em] text-muted-foreground"><span aria-hidden="true" className="inline-block w-[1.8em] border-t-[2px] border-dashed border-foreground" />limit: {at}</p>;

/* ---------- one small box for each message ---------- */
export type Box = "full" | "empty" | "framed";
const BOX: Record<Box, string> = { full: "border-foreground bg-foreground", empty: "border-muted-foreground", framed: "border-[1.5px] border-foreground [background-image:repeating-linear-gradient(45deg,transparent_0_2px,var(--foreground)_2px_3.5px)]" };
export const One = ({ look, size = "0.85em" }: { look: Box; size?: string }) => <i aria-hidden="true" className={cn("inline-block shrink-0 rounded-[1.5px] border", BOX[look])} style={{ width: size, height: size }} />;
export const Boxes = ({ looks, cols, cell = "0.62em", label, ms = 0 }: { looks: Box[]; cols: number; cell?: string; label: string; ms?: number }) => (
  <span role="img" aria-label={label} className="sc-fade grid w-fit shrink-0 gap-[0.16em]" style={{ gridTemplateColumns: `repeat(${cols}, ${cell})`, gridAutoRows: cell, ...wait(ms) }}>
    {looks.map((look, i) => <i key={i} className={cn("rounded-[1.5px] border", BOX[look])} />)}
  </span>
);

/* ---------- tables of a model ---------- */
/** A frozen table is pale and has a lock. A trained one is striped, or has a strong frame when numbers stand in it. */
export type Kind = "frozen" | "trained" | "plain";
const TABLE: Record<Kind, string> = {
  frozen: "border border-foreground/45 bg-foreground/15",
  trained: "border-[1.5px] border-foreground bg-card",
  plain: "border border-muted-foreground bg-card",
};
const STRIPES = "[background-image:repeating-linear-gradient(45deg,transparent_0_2px,var(--foreground)_2px_3.5px)]";
export function Grid({ rows, cols, kind = "frozen", values, marked = [], cell = "1em", across = cell, down = cell, label, ms, gap = "0.1em" }: { rows: number; cols: number; kind?: Kind; values?: (string | number)[]; marked?: number[]; cell?: string; across?: string; down?: string; label: string; ms?: number; gap?: string }) {
  return (
    <span role="img" aria-label={label} className={cn("grid w-fit shrink-0", ms !== undefined && "sc-fade")} style={{ gridTemplateColumns: `repeat(${cols}, ${across})`, gridAutoRows: down, gap, ...(ms === undefined ? {} : wait(ms)) }}>
      {range(rows * cols).map((i) => (
        <i key={i} className={cn("grid place-items-center rounded-[1.5px] not-italic", TABLE[kind], kind === "trained" && !values && STRIPES, marked.includes(i) && "border-[2.5px] border-foreground bg-accent font-bold")}>
          {values ? <span className={cn("t-small leading-none tabular-nums", marked.includes(i) && "font-bold")}>{values[i]}</span> : null}
        </i>
      ))}
    </span>
  );
}
export const Lock = ({ className }: { className?: string }) => <LockIcon aria-hidden="true" strokeWidth={2.4} className={cn("size-[1em] shrink-0", className)} />;
/** A large table with a lock on it. */
export const Frozen = ({ children }: { children: ReactNode }) => (
  <span className="relative grid w-fit place-items-center">
    {children}
    <span className="absolute grid size-[2.1em] place-items-center rounded-full border-[1.5px] border-foreground bg-card"><Lock /></span>
  </span>
);
export const Looks = ({ trained = "trained", frozen = "frozen" }: { trained?: ReactNode; frozen?: ReactNode }) => (
  <p className="t-small flex flex-wrap items-center justify-center gap-x-[1.2em] gap-y-[0.2em]">
    <span className="inline-flex items-center gap-[0.35em]"><One look="framed" />{trained}</span>
    <span className="inline-flex items-center gap-[0.35em]"><i aria-hidden="true" className={cn("inline-block size-[0.85em] rounded-[1.5px]", TABLE.frozen)} /><Lock />{frozen}</span>
  </p>
);
/** The tall table stands at the left and the wide one above, so that a row and a column meet in one place of the table between them. */
export const Falk = ({ tall, wide, middle }: { tall: ReactNode; wide: ReactNode; middle: ReactNode }) => (
  <span className="grid w-fit grid-cols-[auto_auto] items-start justify-items-start gap-[0.4em]">
    <span />{wide}{tall}{middle}
  </span>
);
/** The drawn large table has this many rows and columns. It stands for a table of any size. */
export const SIDE = 8;
export const Large = ({ cell = "1em", label = "a large table, frozen" }: { cell?: string; label?: string }) => <Frozen><Grid rows={SIDE} cols={SIDE} cell={cell} label={label} /></Frozen>;
/** A thin table is half as thick as one place of the large one. */
export const Tall = ({ cell = "1em" }: { cell?: string }) => <Grid rows={SIDE} cols={1} kind="trained" cell={cell} across={`calc(${cell} / 2)`} label="a tall thin table, trained" />;
export const Wide = ({ cell = "1em" }: { cell?: string }) => <Grid rows={1} cols={SIDE} kind="trained" cell={cell} down={`calc(${cell} / 2)`} label="a wide thin table, trained" />;
