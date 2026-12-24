import { useState } from "react";
import type { Panel } from "@/content/types";
import { data, rank, titleOf } from "@/lib/search";
import { cn } from "@/lib/utils";
import { useNarrow } from "../pipe";
import { type Dot, placeLabels } from "./map-layout";
import { Label } from "./parts";

export const shortTitle = (id: string) => titleOf[id]!.replace(/,.*$/, "");
// A narrow map has no room for the full product names.
export const mapLabel = (id: string, narrow: boolean) => (narrow ? shortTitle(id).replace(/ (desk|floor) lamp$/, "") : shortTitle(id));
const PLAIN = data.questions.map((q, i) => ({ q, i })).filter(({ q }) => q.kind === "plain");

interface Props extends Omit<Extract<Panel, { p: "map" }>, "p"> {
  /** When set, a click on a point picks that page. */
  onPick?: (page: string) => void;
}

export default function HelpMap({ q: first, free, onPick }: Props) {
  const [chosen, setChosen] = useState<number | null>(null);
  const q = chosen ?? first;
  const narrow = useNarrow();
  const W = narrow ? 340 : 640, H = narrow ? 400 : 290, size = narrow ? 11.5 : 13;
  const pad = 14;
  const at = ([x, y]: [number, number]) => ({ x: pad + x * (W - 2 * pad), y: pad + y * (H - 2 * pad) });

  const hits = q === undefined ? [] : rank("meaning", q).slice(0, 3);
  const scores = new Map(hits.map((h) => [h.page, h.score]));
  // The error code lists are not drawn on the map, but one of them can still be third closest.
  const drawn = hits.filter((h) => data.map.pages[h.page]);
  const hidden = hits.filter((h) => !data.map.pages[h.page]);
  const asked = q === undefined ? null : at(data.map.questions[String(data.questions[q]!.id)]!);
  const dots: Dot[] = data.pages
    .filter((p) => data.map.pages[p.id])
    .map((p) => ({ id: p.id, ...at(data.map.pages[p.id]!), text: scores.has(p.id) ? `${mapLabel(p.id, narrow)} ${scores.get(p.id)!.toFixed(2)}` : mapLabel(p.id, narrow) }));
  // The question's own point is placed too, so no page label covers it.
  const labels = placeLabels(asked ? [...dots, { id: "", ...asked, text: "The question" }] : dots, W, H, size);
  const spot = (id: string) => dots.find((d) => d.id === id)!;
  const right = q === undefined ? null : data.questions[q]!.page;

  return (
    <div className="flex flex-col gap-2">
      {free ? (
        <label className="flex flex-wrap items-center gap-2 text-[14px]">
          <span className="text-muted-foreground">Question</span>
          <select value={q} onChange={(e) => setChosen(Number(e.target.value))} className="min-h-10 min-w-0 flex-1 rounded-full border-[1.5px] border-foreground bg-card px-3 text-[15px]">
            {PLAIN.map(({ q: item, i }) => <option key={item.id} value={i}>{item.question}</option>)}
          </select>
        </label>
      ) : q !== undefined ? <p className="font-serif text-[17px]">“{data.questions[q]!.question}”</p> : null}
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full rounded-[10px] border bg-card font-sans" role="img"
        aria-label={`A map of ${dots.length} help pages. Pages with a similar meaning are close together.`}>
        {asked ? drawn.map((h) => <line key={h.page} x1={asked.x} y1={asked.y} x2={spot(h.page).x} y2={spot(h.page).y} className="animate-fade stroke-meaning" strokeWidth={h === hits[0] ? 2.5 : 1.25} />) : null}
        {labels.filter((l) => l.id).map((l) => (
          <g key={l.id} data-page={l.id} onClick={onPick ? () => onPick(l.id) : undefined} className={cn(onPick && "group cursor-pointer")}>
            {onPick ? <circle cx={l.x} cy={l.y} r="11" fill="transparent" /> : null}
            <circle cx={l.x} cy={l.y} r="5" className={cn(scores.has(l.id) ? "fill-meaning" : "fill-foreground/55", onPick && "group-hover:fill-meaning")} />
            <text x={l.lx} y={l.ly + size * 0.35} textAnchor={l.anchor} fontSize={size} className={cn(scores.has(l.id) ? "fill-foreground font-semibold" : "fill-muted-foreground", onPick && "group-hover:fill-foreground group-hover:underline")}>{l.text}</text>
          </g>
        ))}
        {asked ? (
          <g key={q} className="map-land">
            <circle cx={asked.x} cy={asked.y} r="8" className="fill-meaning stroke-card" strokeWidth="2" />
            {labels.filter((l) => !l.id).map((l) => <text key="q" x={l.lx} y={l.ly + size * 0.35} textAnchor={l.anchor} fontSize={size} className="fill-meaning font-semibold">{l.text}</text>)}
          </g>
        ) : null}
      </svg>
      {right ? (
        <p aria-live="polite" className="text-[14px]">
          First page: <b>{titleOf[hits[0]!.page]}</b>, {hits[0]!.score.toFixed(2)}.{" "}
          {hits[0]!.page === right ? <span className="text-good">✓ That is the right page.</span> : <span className="text-bad">✕ The right page is {titleOf[right]}.</span>}
          {hidden.map((h) => <span key={h.page} className="text-muted-foreground"> Also close, but not drawn: {titleOf[h.page]}, {h.score.toFixed(2)}.</span>)}
        </p>
      ) : <Label>Each point is one help page.</Label>}
    </div>
  );
}
