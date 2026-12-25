import { useRef } from "react";
import { cn } from "@/lib/utils";
import { Note, wait } from "../scenes/shapes";
import { useBox, useCalm } from "../use-room";

const FIRST = { width: 720, height: 340 };
const FOOT = 30;
/** Two texts at their measured distance from a question: 1 minus the score. The first one stands above, and the second one below. */
export function Reach({ items, note, label }: { items: [Item, Item]; note: string; label: string }) {
  const holder = useRef<HTMLDivElement>(null);
  const box = useBox(holder, FIRST);
  useCalm(holder, box);
  if (!box) return <div ref={holder} data-early="" className="h-[21rem] max-[899px]:h-[17rem]" />;
  const { width, height } = box, narrow = width < 520, q = { x: 24, y: (height - FOOT) / 2 };
  const scale = (width - q.x - (narrow ? 24 : 110)) / Math.max(...items.map((i) => 1 - i.score));
  const at = (distance: number, turn: number) => ({ x: q.x + distance * scale * Math.cos(turn), y: q.y + distance * scale * Math.sin(turn) });
  const turn = Math.min(0.3, (q.y - 44) / (width - 110)), end = q.y / scale;
  return (
    <div ref={holder} className="relative h-[21rem] text-base max-[899px]:h-[17rem]">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label} className="absolute inset-0 size-full font-sans">
        {[0.2, 0.4, 0.6].map((d) => { const t = Math.asin(Math.min(1, end / d)), a = at(d, -t), b = at(d, t); return <path key={d} d={`M${a.x} ${a.y}A${d * scale} ${d * scale} 0 0 1 ${b.x} ${b.y}`} fill="none" strokeWidth="1.5" className="stroke-border" />; })}
        {items.map(({ name, score, bad }, i) => {
          const to = at(1 - score, i ? turn : -turn), side = i ? 26 : -24;
          return (
            <g key={name}>
              <line pathLength={1} x1={q.x} y1={q.y} x2={to.x} y2={to.y} strokeWidth="2" className={cn("sc-line", bad ? "stroke-bad" : "stroke-meaning")} style={wait(200 + i * 500)} />
              <g className="sc-fade" style={wait(700 + i * 500)}>
                <circle cx={to.x} cy={to.y} r="7" className={bad ? "fill-bad" : "fill-meaning"} />
                <text x={to.x + (narrow && i ? 12 : 0)} y={to.y + side} dy="0.35em" textAnchor={narrow && i ? "end" : "middle"} fontSize={narrow ? 15 : 17} className="sp-halo fill-foreground font-semibold">{name} <tspan className={bad ? "fill-bad" : "fill-meaning"}>{score.toFixed(2)}</tspan></text>
              </g>
            </g>
          );
        })}
        <circle cx={q.x} cy={q.y} r="8.5" className="fill-meaning" />
        <text x={q.x - 10} y={q.y - 24} fontSize={narrow ? 15 : 17} className="sp-halo fill-meaning font-semibold">The question</text>
      </svg>
      <div className="absolute inset-x-0 bottom-0"><Note>{note}</Note></div>
    </div>
  );
}
interface Item { name: string; score: number; bad?: boolean }
