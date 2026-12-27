import { ArrowDownIcon, ArrowRightIcon, ArrowUpIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { ARROW, BOXED } from "./parts";
import { Bars, type BarRow, wait } from "./shapes";
import { Tok } from "./tokens";

export const WIDE = "mx-auto w-full max-w-[26em] min-[900px]:text-[1.15em]";
export const two = (x: number) => x.toFixed(2);
export const one = (x: number) => x.toFixed(1);
export const signed = (text: string) => text.replace("-", "−");
export const percent = (x: number) => `${(x * 100).toFixed(1)}%`;

/** The start of a text, as its tokens. It has this form in every picture of the lesson. */
export const Start = ({ words = ["Your", "lamp"], className }: { words?: string[]; className?: string }) => (
  <span className={cn("flex flex-wrap items-center justify-center gap-[0.3em]", className)}>{words.map((t, i) => <Tok key={i} t={t} />)}</span>
);
export const Hidden = ({ wide }: { wide?: boolean }) => <span aria-label="hidden" role="img" className={cn("block h-[1.9em] rounded-md border-[1.5px] border-dashed border-muted-foreground", wide ? "w-[6em]" : "w-[3.4em]")} />;
export const Box = ({ children, on, className, ms }: { children: ReactNode; on?: boolean; className?: string; ms?: number }) => (
  <p className={cn(BOXED, "text-center", on && "border-[1.5px] border-foreground bg-accent font-semibold", ms !== undefined && "sc-in", className)} style={ms === undefined ? undefined : wait(ms)}>{children}</p>
);
export const Down = () => <ArrowDownIcon aria-hidden="true" className={cn(ARROW, "mx-auto")} />;
export const Up = () => <ArrowUpIcon aria-hidden="true" className={cn(ARROW, "mx-auto")} />;
/** For a picture with little in it, so that it does not look lost in a large panel. */
export const BIG = "min-[900px]:!text-[1.5em]";
export const Right = () => <ArrowRightIcon aria-hidden="true" className={ARROW} />;
export const Col = ({ children, className }: { children: ReactNode; className?: string }) => <div className={cn(WIDE, "flex flex-col items-center gap-[0.8em] text-center", className)}>{children}</div>;

/** Bars of a loss. All of them start at 0 and end at 6.5, so two pictures can be compared. */
export const Losses = ({ rows, label = "9em", name = "loss: a shorter bar is better" }: { rows: [ReactNode, number, string?, boolean?][]; label?: string; name?: string }) => (
  <div className="w-full text-left">
    {name ? <p className="t-small mb-[0.4em] text-muted-foreground">{name}</p> : null}
    <Bars label={label} room="5.2em" thick="1.3em" gap="0.55em" step={150} rows={rows.map(([name, loss, text, on]): BarRow => ({ label: name, value: loss / 6.5, text: text ?? one(loss), tone: on ? "ink" : "quiet", strong: on }))} />
  </div>
);

interface Line { points: number[][]; dashed?: boolean }
interface Tag { x: number; y: number; text: ReactNode; end?: boolean }
/** A curve of losses. The names stand at the lines, at a place in the units of the two axes. */
export function Chart({ xMax, yMax = 6.5, lines, blind, tags, ticks, xName, yName = "loss", dots, level }: { xMax: number; yMax?: number; lines: Line[]; blind?: number; tags: Tag[]; ticks: number[]; xName: string; yName?: string; dots?: number[][]; level?: number[] }) {
  const x = (v: number) => (100 * v) / xMax, y = (v: number) => 100 - (100 * v) / yMax;
  const steps = yMax > 20 ? [0, 50, 100, 150] : [0, 2, 4, 6];
  return (
    <div className="t-small w-full text-left tabular-nums">
      <p className="mb-[0.5em] text-muted-foreground">{yName}</p>
      <div className="grid grid-cols-[2.4em_1fr] gap-x-[0.4em]">
        <div className="relative">{steps.map((v) => <span key={v} className="absolute right-0 -translate-y-1/2 text-muted-foreground" style={{ top: `${y(v)}%` }}>{v}</span>)}</div>
        <div className="relative h-[15em] max-[899px]:h-[11em]">
          <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
            <path d="M0 0V100H100" fill="none" vectorEffect="non-scaling-stroke" className="stroke-muted-foreground" />
            {blind === undefined ? null : <line x1="0" x2="100" y1={y(blind)} y2={y(blind)} strokeDasharray="2 4" vectorEffect="non-scaling-stroke" className="stroke-muted-foreground" />}
            {level?.map((v) => <line key={v} x1="0" x2="100" y1={y(v)} y2={y(v)} strokeDasharray="1 3" vectorEffect="non-scaling-stroke" className="stroke-muted-foreground" />)}
            {lines.map((line, i) => <polyline key={i} points={line.points.map(([a, b]) => `${x(a!)},${y(b!)}`).join(" ")} fill="none" strokeWidth="2" strokeDasharray={line.dashed ? "7 4" : undefined} vectorEffect="non-scaling-stroke" className="sc-fade stroke-foreground" style={wait(i * 250)} />)}
          </svg>
          {dots?.map(([a, b]) => <span key={a} aria-hidden="true" className="sc-fade absolute size-[0.8em] -translate-1/2 rounded-full border-[2px] border-foreground bg-card" style={{ left: `${x(a!)}%`, top: `${y(b!)}%`, ...wait(500) }} />)}
          {tags.map((tag, i) => <span key={i} className={cn("sc-fade absolute -translate-y-1/2 whitespace-nowrap", tag.end && "-translate-x-full")} style={{ left: `${x(tag.x)}%`, top: `${y(tag.y)}%`, ...wait(400) }}>{tag.text}</span>)}
        </div>
        <span />
        <div className="relative mt-[0.3em] h-[1.4em] text-muted-foreground">{ticks.map((v, i) => <span key={v} className={cn("absolute", i === ticks.length - 1 ? "-translate-x-full" : i ? "-translate-x-1/2" : "")} style={{ left: `${x(v)}%` }}>{v.toLocaleString("en-US")}</span>)}</div>
        <span />
        <p className="text-center text-muted-foreground">{xName}</p>
      </div>
    </div>
  );
}
