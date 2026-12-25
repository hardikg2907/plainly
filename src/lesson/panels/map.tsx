import { useRef, useState } from "react";
import type { Panel } from "@/content/types";
import { data, rank, titleOf } from "@/lib/search";
import { cn } from "@/lib/utils";
import { Ask, now, Say } from "../scenes/shapes";
import { readable, rem, useRoom } from "../use-room";
import { useShort } from "../pipe";
import { type Dot, placeLabels } from "./map-layout";
import { Label } from "./parts";

export const shortTitle = (id: string) => titleOf[id]!.replace(/,.*$/, "");
// A narrow map has no room for the full product names.
export const mapLabel = (id: string, narrow: boolean) => (narrow ? shortTitle(id).replace(/ (desk|floor) lamp$/, "") : shortTitle(id));
const PLAIN = data.questions.map((q, i) => ({ q, i })).filter(({ q }) => q.kind === "plain");

export const PAD = 16;
/** One unit is one pixel at the full size of the site, so the names are never smaller than they look here. A smaller map needs more height, or its names touch. */
export function mapSize(width: number, short = false) {
  const narrow = width < 540;
  return { W: width, H: narrow ? (width < 335 ? 380 : 320) : width < 650 ? 320 : short ? 230 : 280, size: !narrow ? 14 : width < 330 ? 12.5 : 13, narrow };
}

/** All help pages as points. `pages` limits the points, and `question` puts a question on the same map. */
interface Drawing {
  pages?: string[];
  question?: number;
  /** Lines and scores to the closest pages. */
  lines?: boolean;
  /** Lets the points come in one after another. */
  arrive?: boolean;
  onPick?: (page: string) => void;
}
export function MapDrawing({ pages, question: q, lines, arrive, onPick }: Drawing) {
  const holder = useRef<HTMLDivElement>(null);
  const { width, scale } = useRoom(holder, 724);
  const { W, H, size: full, narrow } = mapSize(width, useShort());
  const size = readable(full, scale);
  // The room around a name is generous, so a slightly larger text keeps the places of the full size.
  const place = narrow ? size : full;
  const pad = PAD;
  const at = ([x, y]: [number, number]) => ({ x: pad + x * (W - 2 * pad), y: pad + y * (H - 2 * pad) });

  const hits = q === undefined || !lines ? [] : rank("meaning", q).slice(0, 3);
  const scores = new Map(hits.map((h) => [h.page, h.score]));
  // The error code lists are not drawn on the map, but one of them can still be third closest.
  const drawn = hits.filter((h) => data.map.pages[h.page]);
  const asked = q === undefined ? null : at(data.map.questions[String(data.questions[q]!.id)]!);
  const all: Dot[] = data.pages
    .filter((p) => data.map.pages[p.id])
    .map((p) => ({ id: p.id, ...at(data.map.pages[p.id]!), text: scores.has(p.id) ? `${mapLabel(p.id, narrow)} ${scores.get(p.id)!.toFixed(2)}` : mapLabel(p.id, narrow) }));
  // The question's own point is placed too, so no page label covers it.
  const labels = placeLabels(asked ? [...all, { id: "", ...asked, text: "The question" }] : all, W, H, place);
  const spot = (id: string) => all.find((d) => d.id === id)!;
  return (
    <div ref={holder} {...now(q === undefined && !pages)}>
    <svg style={{ width: rem(W), height: rem(H) }} viewBox={`0 0 ${W} ${H}`} className="block rounded-lg border bg-card font-sans" role="img"
      aria-label={`A map of ${pages?.length ?? all.length} help pages. Pages with a similar meaning are close together.`}>
      {asked ? drawn.map((h, i) => <line key={h.page} pathLength={1} x1={asked.x} y1={asked.y} x2={spot(h.page).x} y2={spot(h.page).y} className="sc-line stroke-meaning" style={{ "--d": `${i * 250}ms` } as React.CSSProperties} strokeWidth={h === hits[0] ? 2.5 : 1.25} />) : null}
      {labels.filter((l) => l.id && (!pages || pages.includes(l.id))).map((l, i) => (
        <g key={l.id} data-page={l.id} {...now(Boolean(pages) || scores.has(l.id))} onClick={onPick ? () => onPick(l.id) : undefined} className={cn(arrive && "sc-fade", onPick && "group cursor-pointer")} style={{ "--d": `${i * 60}ms` } as React.CSSProperties}>
          {onPick ? <circle cx={l.x} cy={l.y} r="14" fill="transparent" /> : null}
          <circle cx={l.x} cy={l.y} r="5" className={cn(scores.has(l.id) ? "fill-meaning" : "fill-muted-foreground", onPick && "group-hover:fill-primary-ink")} />
          <text x={l.lx} y={l.ly + size * 0.35} textAnchor={l.anchor} fontSize={size} className={cn(scores.has(l.id) ? "fill-foreground font-semibold" : "fill-muted-foreground", onPick && "group-hover:fill-primary-ink group-hover:underline")}>{l.text}</text>
        </g>
      ))}
      {asked ? (
        <g key={q} data-now className="map-land">
          <circle cx={asked.x} cy={asked.y} r="8" className="fill-meaning stroke-card" strokeWidth="2" />
          {labels.filter((l) => !l.id).map((l) => <text key="q" x={l.lx} y={l.ly + size * 0.35} textAnchor={l.anchor} fontSize={size} className="fill-meaning font-semibold">{l.text}</text>)}
        </g>
      ) : null}
    </svg>
    </div>
  );
}

interface Props extends Omit<Extract<Panel, { p: "map" }>, "p"> {
  /** When set, a click on a point picks that page. */
  onPick?: (page: string) => void;
}

export default function HelpMap({ q: first, free, onPick }: Props) {
  const [chosen, setChosen] = useState<number | null>(null);
  const q = chosen ?? first;
  const hits = q === undefined ? [] : rank("meaning", q).slice(0, 3);
  const hidden = hits.filter((h) => !data.map.pages[h.page]);
  const right = q === undefined ? null : data.questions[q]!.page;

  return (
    <div className="flex flex-col gap-[0.8em]">
      {free ? (
        <label className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-semibold">Try a question</span>
          <select value={q} onChange={(e) => setChosen(Number(e.target.value))} className="type-body min-h-11 min-w-0 flex-1 rounded-lg border border-control-border bg-background px-3">
            {PLAIN.map(({ q: item, i }) => <option key={item.id} value={i}>{item.question}</option>)}
          </select>
        </label>
      ) : q !== undefined ? <Ask>{data.questions[q]!.question}</Ask> : null}
      <MapDrawing key={q} question={q} lines onPick={onPick} />
      {right ? (
        <p aria-live="polite">
          First page: <b className="font-semibold">{titleOf[hits[0]!.page]}</b>, {hits[0]!.score.toFixed(2)}.{" "}
          {hits[0]!.page === right ? <Say tone="ok">That is the right page.</Say> : <Say tone="bad">The right page is {titleOf[right]}.</Say>}
          {hidden.map((h) => <span key={h.page} className="text-muted-foreground"> Also close, but not drawn: {titleOf[h.page]}, {h.score.toFixed(2)}.</span>)}
        </p>
      ) : <Label>Each point is one help page.</Label>}
    </div>
  );
}
