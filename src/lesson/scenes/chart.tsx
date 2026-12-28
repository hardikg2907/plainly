import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { wait } from "./shapes";

interface Line { points: number[][]; dashed?: boolean; quiet?: boolean }
interface Tag { x: number; y: number; text: ReactNode; end?: boolean }
/** Curves over two axes. The names stand at the lines, at a place in the units of the two axes. */
export function Chart({ xMax, yMax = 6.5, yMin = 0, lines, blind, tags, ticks, xName, yName = "loss", dots, level, steps = yMax > 20 ? [0, 50, 100, 150] : [0, 2, 4, 6] }: { steps?: number[]; xMax: number; yMax?: number; /** Below 0, so that a curve on the line of 0 does not lie on the axis. */ yMin?: number; lines: Line[]; blind?: number; tags: Tag[]; ticks: number[]; xName: string; yName?: string; dots?: number[][]; level?: number[] }) {
  const x = (v: number) => (100 * v) / xMax, y = (v: number) => 100 - (100 * (v - yMin)) / (yMax - yMin);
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
            {lines.map((line, i) => <polyline key={i} points={line.points.map(([a, b]) => `${x(a!)},${y(b!)}`).join(" ")} fill="none" strokeWidth="2" strokeDasharray={line.dashed ? "7 4" : undefined} vectorEffect="non-scaling-stroke" className={cn("sc-fade", line.quiet ? "stroke-muted-foreground" : "stroke-foreground")} style={wait(i * 250)} />)}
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
