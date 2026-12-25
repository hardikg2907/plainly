import { type ReactNode, useRef } from "react";
import { cn } from "@/lib/utils";
import { Note, wait } from "../scenes/shapes";
import { useBox, useCalm } from "../use-room";
import type { Drawing } from "./drawings";
import { TALL } from "./layout";

const FIRST = { width: 760, height: 620 };
export const PAD = 30, TOP = 64, BOTTOM = 72;
/** The place of a point in units, from its share of the width and the height. */
export const placeIn = (box: { width: number; height: number }, x: number, y: number) => ({ x: PAD + x * (box.width - 2 * PAD), y: TOP + y * (box.height - TOP - BOTTOM) });
export const SIDE = { right: [14, 0, "start"], left: [-14, 0, "end"], above: [0, -20, "middle"], below: [0, 22, "middle"] } as const;

/** A few points at places that we made up, to show how something moves. */
export function Drawn({ drawing: { dots, lines }, label, head }: { drawing: Drawing; label: string; head?: ReactNode }) {
  const holder = useRef<HTMLDivElement>(null);
  const box = useBox(holder, FIRST);
  useCalm(holder, box);
  const at = (id: string) => { const d = dots.find((x) => x.id === id)!; return placeIn(box!, d.x, d.y); };
  return (
    <div ref={holder} data-early={box ? undefined : ""} className="relative h-full overflow-hidden text-base">
      {box ? (
        <svg viewBox={`0 0 ${box.width} ${box.height}`} role="img" aria-label={label} className="absolute inset-0 size-full font-sans">
          {lines.map(({ from, to, bad }) => { const a = at(from), b = at(to), place = (id: string) => { const d = dots.find((x) => x.id === id)!; return `${id} ${d.x} ${d.y}`; }; return <line key={`${place(from)} ${place(to)}`} pathLength={1} x1={a.x} y1={a.y} x2={b.x} y2={b.y} strokeWidth="2" className={cn("sc-line", bad ? "stroke-bad" : "stroke-meaning")} style={wait(900)} />; })}
          {dots.map((d) => {
            const [x, y, anchor] = SIDE[d.side], { x: left, y: top } = placeIn(box, d.x, d.y);
            return (
              <g key={d.id} className="sp-move" style={{ transform: `translate(${left}px, ${top}px)` }}>
                <circle r={d.asks ? 8.5 : 6.5} strokeWidth="2" className={cn("stroke-panel", d.asks ? "fill-meaning" : "fill-muted-foreground")} />
                <text x={x} y={y} dy="0.35em" textAnchor={anchor} fontSize={box.width < TALL ? 15 : 17} className={cn("sp-halo font-semibold", d.asks ? "fill-meaning" : "fill-foreground")}>{d.name}</text>
              </g>
            );
          })}
        </svg>
      ) : null}
      {head ? <div className="absolute top-4 right-14 left-4">{head}</div> : null}
      <div className="absolute inset-x-4 bottom-2"><Note>We made up the places in this drawing.</Note></div>
    </div>
  );
}
