import { useState } from "react";
import type { NodeId, Pipe } from "@/content/types";
import { useMedia } from "@/lib/media";
import { cn } from "@/lib/utils";
import { BOX, describe, edges, line, NAMES, NARROW, type Spot, WIDE } from "./pipe-layout";

const FILL: Partial<Record<NodeId, string>> = { meaning: "fill-meaning-soft stroke-meaning", keyword: "fill-keyword-soft stroke-keyword" };
const stroke = (a: NodeId, b: NodeId) => (a === "meaning" || b === "meaning" ? "stroke-meaning" : a === "keyword" || b === "keyword" ? "stroke-keyword" : "stroke-foreground");
const TONE = { ok: "fill-good", bad: "fill-bad", soft: "fill-muted-foreground" };

export const useNarrow = () => useMedia("(max-width: 599px)");

/** The diagram that grows through a lesson. Keep it mounted between steps, so only new parts move. */
export function PipeDiagram({ pipe }: { pipe: Pipe }) {
  const narrow = useNarrow();
  const layout = narrow ? NARROW : WIDE;
  const { at } = layout;
  // What was there on the first render never animates.
  const [initial] = useState(() => new Set(pipe.show));
  const isNew = (n: NodeId) => !initial.has(n);
  const split = (n: NodeId) => (n === "meaning" || n === "keyword") && isNew(n);

  return (
    <svg viewBox={`0 0 ${layout.width} ${layout.height}`} role="img" aria-label={describe(pipe)} className="block w-full overflow-visible font-sans">
      <g fill="none" strokeWidth="1.5">
        {edges(pipe.show, at).map(([a, b]) => {
          const check = a === "test";
          return (
            <path key={`${a}-${b}`} d={line(at[a], at[b], check)} pathLength={check ? undefined : 1} strokeDasharray={check ? "4 4" : undefined}
              className={cn(stroke(a, b), (isNew(a) || isNew(b)) && (check ? "animate-fade" : "pipe-draw"))} />
          );
        })}
      </g>
      {pipe.show.map((n) => {
        const spot: Spot = at[n];
        const focus = pipe.focus === n;
        const note = pipe.notes?.[n];
        // These two have a line under them, so their note sits beside the box.
        const side = n === "cut" && !narrow;
        // On a phone the same two notes end at the box's right edge, clear of the line.
        const end = narrow && (n === "cut" || n === "pages");
        const from = narrow ? { "--from": "0px", transform: "" } : { "--from": n === "meaning" ? "46px" : "-46px" };
        return (
          <g key={n} data-node={n} className={cn(split(n) ? "pipe-split" : isNew(n) && "pipe-grow")} style={split(n) ? (from as React.CSSProperties) : undefined}>
            {focus ? <rect x={spot.x - spot.w / 2 - 4} y={spot.y - BOX / 2 - 4} width={spot.w + 8} height={BOX + 8} rx="13" fill="none" strokeWidth="1.5" className="stroke-foreground" /> : null}
            <rect x={spot.x - spot.w / 2} y={spot.y - BOX / 2} width={spot.w} height={BOX} rx="10" strokeWidth="1.5" className={FILL[n] ?? "fill-card stroke-foreground"} />
            <text x={spot.x} y={spot.y + 5} textAnchor="middle" fontSize="14.5" className={cn("fill-foreground", focus ? "font-semibold" : "font-medium")}>{NAMES[n]}</text>
            {note ? (
              <text
                x={side ? spot.x + spot.w / 2 + 10 : end ? spot.x + spot.w / 2 : spot.x}
                y={side ? spot.y + 5 : spot.y + BOX / 2 + (focus ? 20 : 16)}
                textAnchor={side ? "start" : end ? "end" : "middle"}
                // The outline in the page colour keeps the note readable where a line passes under it.
                fontSize="13" paintOrder="stroke" strokeWidth="5" className={cn("stroke-background", TONE[note.tone ?? "soft"])}>
                {note.tone === "bad" ? "✕ " : note.tone === "ok" ? "✓ " : ""}{note.t}
              </text>
            ) : null}
          </g>
        );
      })}
    </svg>
  );
}
