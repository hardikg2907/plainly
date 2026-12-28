import { useEffect, useRef } from "react";
import { play } from "@/components/move";
import { cn } from "@/lib/utils";
import { Box, type Look, UNIT } from "./iso";
import { PICTURES } from "./pictures";
import "./home.css";

/** Half the side of a layer, its height, and the room between two layers. */
const HALF = 1.75, HIGH = 0.62, STEP = 0.96, EDGE = 77, WIDTH = 450;
/** The room that each object needs above the top layer. */
const TALL: Record<string, number> = { agents: 66, search: 88, basics: 100 };
export interface Layer { id: string; title: string; look: Look; /** A short state after the title. */ note?: string }

/** One chapter with a thick layer for each lesson, the first one at the bottom, and its object on top. */
export function Stack({ chapter, layers, on, onPoint, className }: { chapter: string; layers: Layer[]; on?: number | null; onPoint?: (i: number | null) => void; className?: string }) {
  const art = useRef<SVGGElement>(null);
  const top = ((layers.length - 1) * STEP + HIGH) * UNIT;
  const above = TALL[chapter] ?? 124;
  const run = () => { if (art.current) play(art.current, PICTURES[chapter]?.moves ?? []); };
  useEffect(() => {
    const timer = setTimeout(() => art.current && play(art.current, PICTURES[chapter]?.moves ?? []), 500);
    return () => clearTimeout(timer);
  }, [chapter]);
  return (
    <svg aria-hidden="true" viewBox={`-88 ${-top - above} ${WIDTH} ${top + above + 50}`} className={cn("stack", className)} onPointerEnter={run} onPointerLeave={() => onPoint?.(null)}>
      {layers.map((l, i) => {
        const y = -(i * STEP + HIGH / 2) * UNIT;
        return (
          <g key={l.id} className="stack-layer" data-on={i === on || undefined} onPointerEnter={() => onPoint?.(i)}>
            <Box at={[-HALF, -HALF, i * STEP]} size={[HALF * 2, HALF * 2, HIGH]} look={i === on ? "white" : l.look} />
            <path className="stack-line" d={`M${EDGE + 5} ${y}h20`} />
            <text x={EDGE + 33} y={y + 6} fontSize={17} data-strong={l.look === "white" || l.look === "done" || i === on || undefined}>{l.title}{l.note ? <tspan className="stack-note" dx="8">{l.note}</tspan> : null}</text>
          </g>
        );
      })}
      <g transform={`translate(0 ${-top})`} ref={art}>{PICTURES[chapter]?.art}</g>
    </svg>
  );
}
