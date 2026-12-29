import { BellIcon, ScaleIcon, UserRoundIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { range, wait } from "./shapes";

// What both halves of the lesson on live monitoring draw: the quality over the days, a field of replies, and the two graders.
//
// A tick passes, a cross fails, a bell is an alert, a question mark is not known yet, and a broken frame is empty or missing.
// A round "grade" is what a person writes. A square word in the code font is the verdict of a judge.

/** The same scale in every picture of the days. */
export const DAYS = 60;
/** The lowest number on the axis, but for a picture that must show a deep fall. */
const FLOOR = 70;
/** Under the lowest number, the axis has a short foot with the break mark. */
const foot = (floor: number) => floor - (100 - floor) / 10;
const across = (day: number) => `${(100 * day) / DAYS}%`;
/** How high `points` of the share are in the chart. */
export const tall = (points: number, floor = FLOOR, top = 100) => `${(100 * points) / (top - foot(floor))}%`;
export const down = (share: number, floor = FLOOR, top = 100) => tall(top - share, floor, top);

/** A line over the days. An alert line is solid, and a share of true or normal quality is dotted. */
export interface Level { at: number; label?: ReactNode; kind: "alert" | "normal" | "old"; from?: number; to?: number }
export interface Dot { day: number; share: number; grey?: boolean; alert?: boolean; big?: boolean }
const LINE = { alert: "h-[2.5px] -translate-y-1/2 bg-foreground max-[899px]:h-[2px]", normal: "-translate-y-[1px] border-t-2 border-dotted border-muted-foreground", old: "h-[1.5px] -translate-y-1/2 bg-muted-foreground" };
/** Where the name of a line stands. Two lines close to each other get one name above and one below. */
function side(of: Level, levels: Level[]) {
  const near = levels.find((l) => l !== of && l.label && Math.abs(l.at - of.at) < 10);
  return !near ? "-translate-y-1/2" : near.at < of.at ? "-translate-y-full" : "translate-y-0";
}

/** Quality over the days: one dot for each day, at its share. */
export function Days({ dots = [], levels = [], paths = [], bells = [], spans = [], ms = 0, step = 12, low, floor = FLOOR, top = 100, fall, children, className }: {
  dots?: Dot[]; levels?: Level[]; /** The true quality, through points of day and share. */ paths?: [number, number][][]; /** An alert on one day, with words under the axis. */ bells?: { day: number; label: ReactNode }[];
  /** Words over a stretch of days. */ spans?: { from: number; to: number; label: ReactNode; top?: boolean }[]; /** A lower chart, where more stands under it. */ low?: boolean; floor?: number; /** Over 100 leaves room for dots at 100. */ top?: number; /** The days count from this one. */ fall?: number; ms?: number; step?: number; children?: ReactNode; className?: string;
}) {
  const y = (share: number) => down(share, floor, top);
  const ticks = floor === FLOOR ? [70, 80, 90, 100] : [floor, 60, 80, 100];
  return (
    <div className={cn("t-small w-full text-left tabular-nums", className)}>
      <p className="mb-[0.3em] text-muted-foreground">share that passes, %</p>
      <div className="grid grid-cols-[2.2em_minmax(0,1fr)_5.4em] gap-x-[0.4em]">
        <div className="relative">{ticks.map((v) => <span key={v} className="absolute right-0 -translate-y-1/2 text-muted-foreground" style={{ top: y(v) }}>{v}</span>)}</div>
        <div data-plot className={cn("relative border-b border-l border-muted-foreground", low ? "h-[9em] max-[899px]:h-[7.5em]" : "h-[13em] max-[899px]:h-[11em]")}>
          <span aria-hidden="true" data-break className="absolute left-0 h-[0.4em] w-[0.9em] -translate-x-1/2 translate-y-1/2 -skew-y-[25deg] border-y-[1.5px] border-muted-foreground bg-card" style={{ bottom: tall((floor - foot(floor)) / 2, floor, top) }} />
          {spans.map((s, i) => <span key={i} className={cn("sc-fade absolute top-0 bottom-0 flex justify-center px-[0.15em] py-[0.3em] text-center leading-tight", s.top ? "items-start" : "items-end", s.from > 0 && "border-l border-muted-foreground")} style={{ left: across(s.from), width: across(s.to - s.from), ...wait(ms + i * 250) }}><span>{s.label}</span></span>)}
          {levels.map((l, i) => <span key={i} data-at={l.at} aria-hidden="true" className={cn("sc-fade absolute block", LINE[l.kind])} style={{ top: y(l.at), left: across(l.from ?? 0), right: `calc(100% - ${across(l.to ?? DAYS)})`, ...wait(ms) }} />)}
          {paths.length ? (
            <svg aria-hidden="true" viewBox={`0 0 ${DAYS} ${top - foot(floor)}`} preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
              {paths.map((points, i) => <polyline key={i} data-true points={points.map(([d, s]) => `${d},${top - s}`).join(" ")} fill="none" strokeWidth="2.5" strokeDasharray="2.5 3" vectorEffect="non-scaling-stroke" className="sc-fade stroke-muted-foreground" style={wait(ms + 250)} />)}
            </svg>
          ) : null}
          {dots.map((d, i) => <i key={i} data-at={d.share} aria-hidden="true" className={cn("sc-fade absolute block size-[0.45em] -translate-1/2 rounded-full max-[899px]:size-[0.38em]", d.grey ? "bg-foreground/35" : "bg-foreground", (d.big || d.alert) && "size-[0.75em] max-[899px]:size-[0.65em]", d.alert && "outline-2 outline-offset-2 outline-foreground")} style={{ left: across(d.day), top: y(d.share), ...wait(ms + i * step) }} />)}
          {children}
        </div>
        <div className="relative">
          {levels.map((l, i) => (l.label ? <span key={i} className={cn("sc-fade absolute left-0 leading-tight whitespace-nowrap", side(l, levels), l.kind === "alert" ? "font-semibold" : "text-muted-foreground")} style={{ top: y(l.at), ...wait(ms) }}>{l.label}</span> : null))}
        </div>
        <span />
        <div className="relative h-[1.4em] text-muted-foreground">
          <span className="absolute left-0">day {fall ? `−${fall}` : 1}</span>
          {fall ? <span className="absolute -translate-x-1/2" style={{ left: across(fall) }}>0</span> : null}
          <span className="absolute right-0">day {DAYS - (fall ?? 0)}</span>
        </div>
        {bells.length ? (
          <>
            <div className="relative col-start-2 h-[1.4em]">
              {bells.map((b) => <span key={b.day} className="sc-in absolute top-0 flex -translate-x-1/2 items-center gap-[0.2em] font-semibold whitespace-nowrap" style={{ left: across(b.day), ...wait(ms + 600) }}><BellIcon aria-label="alert" className="size-[1em] shrink-0" />{b.label}</span>)}
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}

/** One square for each reply or person, row by row. A marked one is black and larger. */
export function Field({ count, columns, marked, label, className }: { count: number; columns: number; marked: (i: number) => boolean; label: string; className?: string }) {
  const rows = Math.ceil(count / columns);
  const squares = (on: boolean, size: number) => range(count).filter((i) => marked(i) === on).map((i) => `M${(i % columns) + (1 - size) / 2} ${Math.floor(i / columns) + (1 - size) / 2}h${size}v${size}h${-size}z`).join("");
  return (
    <svg role="img" aria-label={label} viewBox={`0 0 ${columns} ${rows}`} className={cn("sc-fade block w-full", className)}>
      <path d={squares(false, 0.6)} className="fill-foreground/25" />
      <path data-marked d={squares(true, 0.95)} className="fill-foreground" />
    </svg>
  );
}
/** `marks` places of `count`, spread with no pattern that the eye can follow. */
export const spread = (count: number, marks: number) => {
  const places = new Set(range(marks).map((i) => Math.floor(((i + 0.5 + 0.35 * Math.sin(i * 7)) * count) / marks)));
  return (i: number) => places.has(i);
};

export const Person = ({ name = "person", className }: { name?: ReactNode; className?: string }) => (
  <span className={cn("t-small inline-flex flex-col items-center gap-[0.15em] font-semibold", className)}><UserRoundIcon aria-hidden="true" className="size-[1.8em]" />{name}</span>
);
export const Judge = ({ name = "LLM judge", className }: { name?: ReactNode; className?: string }) => (
  <span className={cn("t-small inline-flex flex-col items-center gap-[0.15em] font-semibold", className)}><ScaleIcon aria-hidden="true" className="size-[1.8em]" />{name}</span>
);
export const Alert = ({ children, className, ms }: { children?: ReactNode; className?: string; ms?: number }) => (
  <span className={cn("t-small inline-flex items-center justify-center gap-[0.35em] rounded-md border-[1.5px] border-foreground bg-accent px-[0.55em] py-[0.15em] font-semibold", ms !== undefined && "sc-in", className)} style={ms === undefined ? undefined : wait(ms)}><BellIcon aria-label="alert" className="size-[1.1em] shrink-0" />{children}</span>
);
