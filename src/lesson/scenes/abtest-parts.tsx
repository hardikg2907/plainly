import { CircleHelpIcon, UserRoundIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Cross, Tick } from "./checks-parts";
import { ANSWER } from "./release-parts";
import { LuckyIcon } from "./reply-parts";
import { now, range, wait } from "./shapes";

// What both picture files of the lesson on A/B tests draw: the two groups, the gap with its range, the days and the signs.
//
// The control is always at the left, flat and grey. The variant is at the right, striped. So colour is never the only sign.

export type Side = "control" | "variant";
export const STRIPES = { backgroundImage: "repeating-linear-gradient(135deg, var(--foreground) 0 1.5px, transparent 1.5px 5px)" };
/** The fill of a group, for a bar or a key. */
export const fillOf = (side: Side) => (side === "control" ? { className: "bg-foreground/30", style: undefined } : { className: "", style: STRIPES });
export const Swatch = ({ side }: { side: Side }) => <i aria-hidden="true" className={cn("inline-block h-[0.85em] w-[1.3em] shrink-0 rounded-[2px] border border-foreground", fillOf(side).className)} style={fillOf(side).style} />;

export const Group = ({ side, title, note, children, ms, on, className }: { side: Side; title?: ReactNode; note?: ReactNode; children?: ReactNode; ms?: number; on?: boolean; className?: string }) => (
  <div {...now(!!on)} className={cn("flex min-w-0 flex-col items-center gap-[0.3em] rounded-lg border-[1.5px] border-muted-foreground bg-card px-[0.4em] py-[0.35em] text-center", on && "border-[2.5px] border-foreground", ms !== undefined && "sc-in", className)} style={ms === undefined ? undefined : wait(ms)}>
    <p className="t-small flex items-center gap-[0.35em] font-semibold"><Swatch side={side} />{title ?? side}</p>
    {note ? <p className="t-small text-muted-foreground">{note}</p> : null}
    {children}
  </div>
);
export const Pair = ({ children, className }: { children: ReactNode; className?: string }) => <div className={cn("grid w-full grid-cols-2 items-stretch gap-[0.5em]", className)}>{children}</div>;

export type Mark = "ok" | "bad" | "ask";
const SIGN = { ok: <Tick label="solved" />, bad: <Cross label="not solved" />, ask: <CircleHelpIcon aria-label="not known" className="size-[1em]" /> };
export const Person = ({ mark, name, ms, className }: { mark?: Mark; name?: ReactNode; ms?: number; className?: string }) => (
  <span className={cn("flex flex-col items-center", ms !== undefined && "sc-in", className)} style={ms === undefined ? undefined : wait(ms)}>
    <UserRoundIcon aria-hidden="true" className="size-[1.5em]" />
    {name ? <span className="t-small">{name}</span> : null}
    {mark ? SIGN[mark] : null}
  </span>
);
export const People = ({ n, ms = 0, className }: { n: number; ms?: number; className?: string }) => (
  <span aria-hidden="true" className={cn("flex flex-wrap justify-center gap-[0.05em]", className)}>{range(n).map((i) => <UserRoundIcon key={i} className="sc-in size-[1.1em]" style={wait(ms + i * 25)} />)}</span>
);

export const Die = ({ label = "by luck", className }: { label?: string; className?: string }) => <LuckyIcon aria-label={label} className={cn("size-[1em]", className)} />;
export const Answer = ({ kind, children, on, ms }: { kind: keyof typeof ANSWER; children: ReactNode; on?: boolean; ms?: number }) => {
  const { Icon } = ANSWER[kind];
  return (
    <div {...now(!!on)} className={cn("t-small flex w-full items-center gap-[0.6em] rounded-lg border bg-card px-[0.6em] py-[0.25em] text-left", on && "border-[2px] border-foreground", ms !== undefined && "sc-in")} style={ms === undefined ? undefined : wait(ms)}>
      <Icon aria-hidden="true" className="size-[1.4em] shrink-0" /><span className="min-w-0">{children}</span>
    </div>
  );
};

/* ---------- the gap with its range ---------- */
/** One scale for every gap of the lesson, in points, with 0 in the middle. */
export const REACH = 20;
export const at = (v: number) => `${(50 * (v + REACH)) / REACH}%`;
const TICKS = [-20, -10, 0, 10, 20];
const signed = (v: number) => String(v).replace("-", "−");
/** A text whose middle stands at one value. It is apart from the mark, so that the mark stays at the value. */
const Under = ({ v, children, className }: { v: number; children: ReactNode; className?: string }) => <span className={cn("t-small absolute top-0 -translate-x-1/2 whitespace-nowrap", className)} style={{ left: at(v) }}>{children}</span>;
export interface GapRow { label?: ReactNode; lo?: number; hi?: number; mid?: number; /** What stands under the ends and the middle, or nothing. */ under?: [ReactNode, ReactNode?, ReactNode?] }
const Post = ({ v, tall }: { v: number; tall?: boolean }) => <i aria-hidden="true" data-mark={v} className={cn("sc-fade absolute block w-[3px] -translate-x-1/2 bg-foreground", tall ? "inset-y-0" : "top-[0.2em] bottom-[0.2em]")} style={{ left: at(v), ...wait(350) }} />;
export function GapLine({ rows, ms = 0, unit = "new − old, in points" }: { rows: GapRow[]; ms?: number; unit?: string }) {
  return (
    <div className="w-full px-[1em] text-left">
      {rows.map((r, i) => (
        <div key={i} className="sc-in" style={wait(ms + i * 250)}>
          {r.label ? <p className="t-small flex items-center justify-center gap-[0.3em] font-semibold">{r.label}</p> : null}
          <div className="relative h-[1.5em]" {...now(i === rows.length - 1)}>
            <i aria-hidden="true" data-mark={0} className="absolute inset-y-0 block w-px -translate-x-1/2 bg-muted-foreground" style={{ left: at(0) }} />
            {r.lo === undefined ? null : <i aria-hidden="true" className="sc-fade absolute top-[0.45em] bottom-[0.45em] block border-y-[1.5px] border-foreground bg-foreground/15" style={{ left: at(r.lo), width: `${(50 * (r.hi! - r.lo)) / REACH}%`, ...wait(ms + i * 250 + 150) }} />}
            {r.lo === undefined ? null : <><Post v={r.lo} /><Post v={r.hi!} /></>}
            {r.mid === undefined ? null : <i aria-hidden="true" data-mark={r.mid} className="absolute top-[0.35em] block size-[0.8em] -translate-x-1/2 rounded-full border-[2px] border-background bg-foreground" style={{ left: at(r.mid) }} />}
          </div>
          {r.under ? (
            <div className="relative h-[1.3em]">
              {r.lo === undefined ? null : <><Under v={r.lo} className="font-semibold">{r.under[0]}</Under><Under v={r.hi!} className="font-semibold">{r.under[1]}</Under></>}
              {r.mid === undefined || !r.under[2] ? null : <Under v={r.mid} className="font-semibold">{r.under[2]}</Under>}
            </div>
          ) : null}
        </div>
      ))}
      <div className="relative border-t-[1.5px] border-muted-foreground" aria-hidden="true">{TICKS.map((v) => <i key={v} className="absolute top-0 block h-[0.3em] w-px bg-muted-foreground" style={{ left: at(v) }} />)}</div>
      <div className="relative h-[1.3em] text-muted-foreground" aria-hidden="true">{TICKS.map((v) => <Under key={v} v={v} className="top-[0.2em]">{signed(v)}</Under>)}</div>
      <p className="t-small text-center text-muted-foreground">{unit}</p>
    </div>
  );
}

/* ---------- the days of the test ---------- */
/** The plan is three weeks, and the same row of days comes back. `sign` stands over a day, and days up to `upto` are filled. */
export function Days({ upto = 0, sign, days = 21, ms = 0 }: { upto?: number; sign?: (day: number) => ReactNode; days?: number; ms?: number }) {
  return (
    <div role="img" aria-label={`${days} days in ${days / 7} weeks`} className="flex w-full gap-[0.35em]">
      {range(days / 7).map((w) => (
        <div key={w} className="min-w-0 flex-1">
          <div className="grid grid-cols-7 items-end gap-[1px]">
            {range(7).map((d) => {
              const day = 7 * w + d + 1;
              return (
                <span key={d} className="flex min-w-0 flex-col items-center gap-[0.15em]">
                  {sign ? <span className="flex h-[1.2em] items-end justify-center">{sign(day)}</span> : null}
                  <i className={cn("sc-fade block h-[1.1em] w-full rounded-[2px] border border-muted-foreground", day <= upto ? "border-foreground bg-foreground" : "bg-card")} style={wait(ms + day * 30)} />
                </span>
              );
            })}
          </div>
          <p className="t-small text-center text-muted-foreground">week {w + 1}</p>
        </div>
      ))}
    </div>
  );
}

/* ---------- lines over the days ---------- */
export interface Series { values: number[]; kind: "ink" | "grey" | "dashed" }
const STROKE = { ink: { stroke: "var(--foreground)", width: 2.5, dash: undefined }, grey: { stroke: "var(--muted-foreground)", width: 1.5, dash: undefined }, dashed: { stroke: "var(--foreground)", width: 1.5, dash: "4 3" } };
/** One value for each day, on a scale from `from` to `to`. Labels are HTML, so they keep their size on a phone. */
export function Lines({ series, from, to, days = 21, ends = ["day 1", `day ${days}`], axis, levels = [], marks = [], className }: { series: Series[]; from: number; to: number; days?: number; ends?: [string, string] | string[]; /** Values that are named at the left, each with a faint line. */ axis?: number[]; levels?: { v: number; text: string }[]; marks?: { day: number; v: number; text?: ReactNode; below?: boolean }[]; className?: string }) {
  const x = (day: number) => (100 * (day - 0.5)) / days, y = (v: number) => (100 * (to - v)) / (to - from);
  return (
    <div className={cn("w-full pr-[0.4em]", axis ? "pl-[2.2em]" : "pl-[0.4em]", className)}>
      <div className="relative h-[7.5em] border-b-[1.5px] border-muted-foreground">
        <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" fill="none" className="absolute inset-0 size-full overflow-visible [clip-path:inset(0_-4px_-4px_-4px)]">
          {axis?.map((v) => (v === from ? null : <line key={v} x1={0} x2={100} y1={y(v)} y2={y(v)} stroke="var(--border)" strokeWidth={1} vectorEffect="non-scaling-stroke" />))}
          {levels.map((l) => <line key={l.text} x1={0} x2={100} y1={y(l.v)} y2={y(l.v)} stroke="var(--foreground)" strokeWidth={2} vectorEffect="non-scaling-stroke" />)}
          {series.map((s, i) => <polyline key={i} className="sc-fade" style={wait(i * 200)} points={s.values.map((v, d) => `${x(d + 1)},${y(v)}`).join(" ")} stroke={STROKE[s.kind].stroke} strokeWidth={STROKE[s.kind].width} strokeDasharray={STROKE[s.kind].dash} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />)}
        </svg>
        {axis?.map((v) => <span key={v} data-mark={v} className="t-small absolute right-full mr-[0.25em] -translate-y-1/2 text-muted-foreground" style={{ top: `${y(v)}%` }}>{v ? `${v}%` : 0}</span>)}
        {levels.map((l) => <span key={l.text} className="t-small absolute right-0 -translate-y-full font-semibold" style={{ top: `${y(l.v)}%` }}>{l.text}</span>)}
        {marks.map((m) => (
          <span key={m.day} data-mark={m.v} className="absolute" style={{ left: `${x(m.day)}%`, top: `${y(m.v)}%` }}>
            <i aria-hidden="true" className="absolute block size-[0.6em] -translate-x-1/2 -translate-y-1/2 rounded-full border-[2px] border-background bg-foreground" />
            {m.text ? <span className={cn("t-small absolute flex items-center gap-[0.25em] rounded bg-card/90 px-[0.2em] font-semibold whitespace-nowrap", m.day > days * 0.75 ? "-translate-x-[92%]" : "-translate-x-1/2", m.below ? "top-[0.5em]" : "bottom-[0.5em]")}>{m.text}</span> : null}
          </span>
        ))}
      </div>
      <p className="t-small flex justify-between text-muted-foreground"><span>{ends[0]}</span><span>{ends[1]}</span></p>
    </div>
  );
}
