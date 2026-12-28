import { CheckIcon, XIcon } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Col as Column, LARGE } from "./parts";
import { now, wait } from "./shapes";
import { WALL } from "./think.data";

export const Col = ({ children, className }: { children: ReactNode; className?: string }) => <Column className={cn(LARGE, className)}>{children}</Column>;
export const Small = ({ children, className, ms }: { children: ReactNode; className?: string; ms?: number }) => <p className={cn("t-small text-muted-foreground", ms !== undefined && "sc-fade", className)} style={ms === undefined ? undefined : wait(ms)}>{children}</p>;
export const Box = ({ children, className, on, ms }: { children: ReactNode; className?: string; on?: boolean; ms?: number }) => (
  <div {...now(!!on)} className={cn("rounded-md border bg-card px-[0.7em] py-[0.35em]", on && "border-[1.5px] border-foreground bg-accent", ms !== undefined && "sc-in", className)} style={ms === undefined ? undefined : wait(ms)}>{children}</div>
);
export const Field = ({ children }: { children: ReactNode }) => <code className="font-mono text-[max(var(--smallest),0.9em)]">{children}</code>;

/* ---------- what goes in and what the model writes ---------- */
/** Three looks, the same in the whole lesson. They differ in shape, so colour is not the only sign. */
export type Look = "in" | "think" | "out";
const shape = (look: Look, x: number, y: number, key: number) => (
  look === "in" ? <rect key={key} x={x + 1.7} y={y + 1.7} width={6.6} height={6.6} rx={1} fill="none" stroke="currentColor" strokeWidth={1.4} />
    : look === "think" ? <path key={key} d={`M${x + 1} ${y + 1}V${y + 9}H${x + 9}Z`} fill="currentColor" />
      : <rect key={key} x={x + 1} y={y + 1} width={8} height={8} rx={1} fill="currentColor" />
);

/** One box for each token, or for `per` tokens. Rows of one screen take the same `cell`, so their lengths compare. */
export function Cells({ runs, columns, cell, per = 1, label, className, ms = 0 }: { runs: { look: Look; n: number }[]; columns: number; cell: number; per?: number; label: string; className?: string; ms?: number }) {
  const all = runs.flatMap(({ look, n }) => Array.from({ length: Math.max(1, Math.round(n / per)) }, () => look));
  const rows = Math.ceil(all.length / columns), wide = Math.min(columns, all.length);
  return (
    <svg role="img" aria-label={label} viewBox={`0 0 ${wide * 10} ${rows * 10}`} className={cn("sc-fade block max-w-full shrink-0 text-foreground", className)} style={{ width: `${wide * cell}em`, ...wait(ms) }}>
      {all.map((look, i) => shape(look, (i % columns) * 10, Math.floor(i / columns) * 10, i))}
    </svg>
  );
}
export const One = ({ look }: { look: Look }) => <svg aria-hidden="true" viewBox="0 0 10 10" className="size-[0.85em] shrink-0 text-foreground">{shape(look, 0, 0, 0)}</svg>;
export const Looks = ({ names }: { names: Partial<Record<Look, string>> }) => (
  <p className="t-small flex flex-wrap items-center justify-center gap-x-[1em] gap-y-[0.2em]">
    {(Object.entries(names) as [Look, string][]).map(([look, name]) => <span key={look} className="inline-flex items-center gap-[0.35em]"><One look={look} />{name}</span>)}
  </p>
);
/** A row of tokens with its name over it. */
export const Named = ({ name, children, className }: { name: ReactNode; children: ReactNode; className?: string }) => (
  <div className={cn("flex w-full flex-col items-center gap-[0.25em]", className)}>
    <p className="t-small font-semibold">{name}</p>
    {children}
  </div>
);
/** Lines of text that are not to be read, for steps whose words do not matter here. */
export const Lines = ({ n, ms = 0, className }: { n: number; ms?: number; className?: string }) => (
  <span aria-hidden="true" className={cn("flex w-full flex-col gap-[0.35em]", className)}>
    {Array.from({ length: n }, (_, i) => <i key={i} className="sc-fade flex items-center gap-[0.3em]" style={wait(ms + i * 70)}><One look="think" /><i className={cn("block h-[0.25em] rounded-full bg-track", ["w-[80%]", "w-[62%]", "w-[72%]"][i % 3])} /></i>)}
  </span>
);
/** The digits that a model wrote, one token each. `under` underlines one of them. */
export const Digits = ({ text, under, className, ms = 0 }: { text: string; under?: number; className?: string; ms?: number }) => (
  <span role="img" aria-label={text} className={cn("inline-flex gap-[0.18em] tabular-nums", className)}>
    {[...text].map((d, i) => (
      <b key={i} aria-hidden="true" className={cn("sc-in grid h-[1.5em] w-[1.1em] place-items-center rounded-[0.2em] border border-foreground font-semibold", under === i && "underline decoration-[3px] underline-offset-[0.2em]")} style={wait(ms + i * 90)}>{d}</b>
    ))}
  </span>
);

/* ---------- the three ways, as bars ---------- */
export type BarWay = "only" | "steps" | "thinking";
/** One pattern for each way in the whole lesson. The triangles are those of one thinking token. */
export const WAY_FILL: Record<BarWay, CSSProperties> = {
  only: { backgroundColor: "var(--foreground)" },
  steps: { backgroundImage: "repeating-linear-gradient(45deg, var(--foreground) 0 2px, transparent 2px 5px)" },
  thinking: { backgroundImage: "linear-gradient(45deg, var(--foreground) 50%, transparent 0)", backgroundSize: "0.45em 0.45em", backgroundPosition: "left bottom" },
};
export const BarKey = ({ ways }: { ways: [BarWay, string][] }) => (
  <p className="t-small flex flex-wrap justify-center gap-x-[1em] gap-y-[0.2em]">
    {ways.map(([way, name]) => <span key={way} className="inline-flex items-center gap-[0.35em]"><i aria-hidden="true" className="h-[0.9em] w-[1.4em] rounded-[2px] border border-foreground" style={WAY_FILL[way]} />{name}</span>)}
  </p>
);

/* ---------- the wall of answers ---------- */
export type Way = "steps" | "thinking";
/** Right is a solid box with a tick, and wrong is a framed box with a cross. */
export const Answer = ({ ok, id, ms, wait: late }: { ok: boolean; id?: string; ms?: number; wait?: number }) => {
  const Icon = ok ? CheckIcon : XIcon;
  return (
    <i data-flip={id} data-wait={late} className={cn("grid size-[var(--cell)] place-items-center rounded-[2px] border", ok ? "border-good bg-good text-background" : "border-bad bg-card text-bad", ms !== undefined && "sc-fade")} style={ms === undefined ? undefined : wait(ms)}>
      <Icon aria-hidden="true" strokeWidth={4} className="size-[80%]" />
    </i>
  );
};
export const Grid = ({ children, cols, label, className }: { children: ReactNode; cols: number; label?: string; className?: string }) => (
  <span role={label ? "img" : undefined} aria-label={label} className={cn("grid w-fit gap-[calc(var(--cell)*0.16)]", className)} style={{ gridTemplateColumns: `repeat(${cols}, var(--cell))` }}>{children}</span>
);
export const WallKey = () => (
  <p className="t-small flex justify-center gap-[1em] [--cell:0.95em]">
    <span className="inline-flex items-center gap-[0.35em]"><Answer ok />right</span>
    <span className="inline-flex items-center gap-[0.35em]"><Answer ok={false} />wrong</span>
  </p>
);
const WAYS: [Way, string][] = [["steps", "steps first"], ["thinking", "thinking"]];
export const rightIn = (list: typeof WALL, way: Way) => list.filter((w) => w[way]).length;
/** All answers to the questions with several steps, once for each way, in fixed places. */
export const Wall = ({ cell = "1em", glide }: { cell?: string; glide?: boolean }) => (
  <div className="flex w-full items-start justify-center gap-[1.2em]" style={{ "--cell": cell } as CSSProperties}>
    {WAYS.map(([way, name]) => (
      <div key={way} className="flex flex-col items-center gap-[0.35em]">
        <p className="t-small font-semibold">{name}</p>
        <Grid cols={8} label={`${name}: ${rightIn(WALL, way)} of ${WALL.length} right`}>
          {WALL.map((w, i) => <Answer key={w.key} id={`${way}-${w.key}`} ok={w[way]} ms={glide ? undefined : i * 8} />)}
        </Grid>
        <p className="font-semibold tabular-nums">{rightIn(WALL, way)} of {WALL.length}</p>
      </div>
    ))}
  </div>
);

/* ---------- the days of the date question ---------- */
export interface Day { text?: ReactNode; tone?: "plain" | "good" | "bad"; count?: number }
/** A strip of days, seven in a row. Days are days of August, so 1 September is day 32. */
export function Calendar({ from, to, days }: { from: number; to: number; days: Partial<Record<number, Day>> }) {
  return (
    <div className="grid w-full grid-cols-7 gap-[0.15em] text-center">
      {Array.from({ length: to - from + 1 }, (_, i) => {
        const at = from + i, mark = days[at];
        const date = at > 31 ? at - 31 : at;
        return (
          <div key={at} className={cn("flex min-h-[2.9em] flex-col items-center justify-start rounded-[0.3em] border bg-card py-[0.1em] leading-tight", mark?.tone === "plain" && "border-[1.5px] border-foreground bg-accent", mark?.tone === "good" && "border-[2px] border-good bg-good-soft", mark?.tone === "bad" && "border-[2px] border-bad bg-bad-soft")}>
            <span className="t-small tabular-nums">{date}{i === 0 || date === 1 ? ` ${at > 31 ? "Sep" : "Aug"}` : ""}</span>
            {mark?.count ? <b className="sc-stamp t-small rounded-full border border-foreground px-[0.35em] leading-[1.3]" style={wait(300 + mark.count * 140)}>+{mark.count}</b> : null}
            {mark?.text ? <b className="sc-fade text-[max(var(--smallest),0.68em)] font-semibold" style={wait(250)}>{mark.text}</b> : null}
          </div>
        );
      })}
    </div>
  );
}
