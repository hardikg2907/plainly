import { CpuIcon } from "lucide-react";
import { useLayoutEffect, useMemo, useRef } from "react";
import { cn } from "@/lib/utils";
import { Ask, Note, wait } from "../scenes/shapes";
import { useBox, useCalm } from "../use-room";
import { fanLayout, type Layout, mapLayout, Q, type Spot, TALL } from "./layout";
import { PAGES, QUESTIONS } from "./space.data";
import { headRoom, namedIn, SHARE, type Thought, THOUGHTS } from "./thoughts";

/** Tests and a hidden page have no size. */
const FIRST = { width: 760, height: 620 };
/** Room for one line of a note under the points. */
const FOOT = 30;
const move = ({ x, y }: Spot) => ({ transform: `translate(${x}px, ${y}px)` });
const pageAt = (id: string) => PAGES.findIndex((p) => p.id === id);
const quick = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

interface Marks {
  /** Pages with a name, with a line to the question, and the ones that are there at all. */
  names?: string[]; lines?: string[]; only?: string[];
  scores?: boolean;
  good?: string;
  /** The result list, when each named point shows its place in it. */
  places?: string[];
  /** The question is not at its place yet. */
  away?: boolean;
  /** Names and lines wait until the points stand still. */
  after?: number;
}
/** The points, the lines and the names. A point glides when its place changes, and a name comes in at its place. */
function Points({ layout: l, names = [], lines = [], only, scores, good, places, away, after = 0 }: Marks & { layout: Layout }) {
  const color = (id: string) => (good === id ? "fill-good" : lines.includes(id) ? "fill-meaning" : names.includes(id) ? "fill-foreground" : "fill-muted-foreground/75");
  return (
    <>
      <g className={cn("sp-soft", l.arcs.length && scores ? "opacity-100" : "opacity-0")} aria-hidden="true">
        {l.arcs.map((a) => <path key={a.value} d={a.path} fill="none" strokeWidth="1.5" className="sc-fade stroke-border" style={wait(500)} />)}
        {scores ? l.arcs.map((a) => <text key={a.value} x={a.x} y={a.y} dy="0.35em" textAnchor="middle" fontSize="14" className="sc-fade sp-halo fill-muted-foreground">{a.value}</text>) : null}
      </g>
      {l.q ? lines.map((id, i) => {
        const to = l.dots[pageAt(id)]!, dx = to.x - l.q!.x, dy = to.y - l.q!.y, far = Math.hypot(dx, dy) || 1;
        return <line key={id} pathLength={1} x1={l.q!.x + (dx / far) * 13} y1={l.q!.y + (dy / far) * 13} x2={to.x - (dx / far) * 10} y2={to.y - (dy / far) * 10} strokeWidth="2" className={cn("sc-line", good === id ? "stroke-good" : "stroke-meaning")} style={wait(after + i * 120)} />;
      }) : null}
      {PAGES.map((p, i) => {
        const name = names.includes(p.id) ? l.names.get(p.id) : undefined, dot = l.dots[i]!, there = !only || only.includes(p.id);
        const place = name && places ? places.indexOf(p.id) + 1 : 0;
        return (
          <g key={p.id} data-page={p.id} className={cn("sp-move", !there && "opacity-0")} style={move(dot)}>
            <circle r={place ? 9 : name ? 6.5 : 5} className={cn("sp-dot", color(p.id))} />
            {place ? <text dy="0.35em" textAnchor="middle" fontSize="12" className="fill-panel font-bold">{place}</text> : null}
            {name ? (
              <text x={name.x - dot.x} y={name.y - dot.y} dy="0.35em" textAnchor={name.anchor} fontSize={l.size} className="sc-fade sp-halo fill-foreground font-semibold" style={wait(after + (lines.length ? 350 : 0))}>
                {name.text.replace(/ \d\.\d+$/, "")}{scores && / \d\.\d+$/.test(name.text) ? <tspan className={good === p.id ? "fill-good" : "fill-meaning"}>{/ \d\.\d+$/.exec(name.text)![0]}</tspan> : null}
              </text>
            ) : null}
          </g>
        );
      })}
      {l.q ? (
        <g data-question="" className={cn("sp-move", away && "opacity-0")} style={move(l.q)}>
          <circle r="8.5" className="fill-meaning stroke-panel" strokeWidth="2" />
          <Label layout={l} text="The query" />
        </g>
      ) : null}
    </>
  );
}
/** `text` replaces the name that the layout made room for. It must not be longer. */
function Label({ layout: l, text }: { layout: Layout; text?: string }) {
  const name = l.names.get(Q);
  return name ? <text x={name.x - l.q!.x} y={name.y - l.q!.y} dy="0.35em" textAnchor={name.anchor} fontSize={l.size} className="sp-halo fill-meaning font-semibold">{text ?? name.text}</text> : null;
}

/** The pages as points: on the flat map, or at their measured distance from a question. */
export function Space({ at }: { at: number }) {
  const t: Thought = THOUGHTS[at]!;
  const holder = useRef<HTMLDivElement>(null), svg = useRef<SVGSVGElement>(null), model = useRef<HTMLDivElement>(null);
  const box = useBox(holder, FIRST);
  const layout = useMemo(() => {
    if (!box) return null;
    const { width } = box, height = box.height - FOOT;
    if (t.mode === "map") return mapLayout({ width, height, top: t.q === undefined && !t.head ? 24 : headRoom(width, false) }, t.names ?? [], t.q);
    const { names, scores } = namedIn(t.q!);
    return fanLayout({ width, height, top: headRoom(width, true) }, t.q!, names, scores);
  }, [box, t]);

  // The question leaves the model and flies to its place on the map.
  useLayoutEffect(() => {
    const point = svg.current?.querySelector<SVGGElement>("[data-question]"), from = model.current?.getBoundingClientRect(), to = svg.current?.getBoundingClientRect();
    if (t.asked !== "lands" || !point || !from || !to?.width || typeof point.animate !== "function" || quick()) return;
    const one = to.width / svg.current!.viewBox.baseVal.width, end = getComputedStyle(point).transform;
    const start = `translate(${(from.left + from.width / 2 - to.left) / one}px, ${(from.bottom - to.top) / one + 6}px)`;
    const flight = point.animate([{ transform: start, opacity: 0 }, { opacity: 1, offset: 0.2 }, { transform: end, opacity: 1 }], { duration: 950, delay: 150, fill: "backwards", easing: "cubic-bezier(0.45, 0, 0.2, 1)" });
    return () => flight.cancel();
  }, [t, layout]);
  useCalm(holder, box);

  const q = t.q === undefined ? null : QUESTIONS[t.q]!;
  return (
    <div ref={holder} data-early={box ? undefined : ""} className="relative h-full overflow-hidden text-base">
      {box && layout ? (
        <svg ref={svg} viewBox={`0 0 ${box.width} ${box.height}`} role="img" className="absolute inset-0 size-full font-sans" aria-label={t.mode === "map" ? "A map of the help pages. Pages with a similar meaning are close together." : "The query and the help pages at their measured distance from it."}>
          <Points layout={layout} names={t.names} lines={t.lines} only={t.only} scores={t.scores} good={t.good} places={t.ranked ? q!.five : undefined} away={t.asked === "model"} after={t.after} />
        </svg>
      ) : null}
      {q ? (
        <div className={cn("absolute top-4 right-14 left-4 flex", box && box.width < TALL ? "flex-col items-start" : "items-center")}>
          <div key={q.text} className="sc-fade"><Ask>{q.text}</Ask></div>
          {t.asked ? (
            <>
              <span aria-hidden="true" className={cn("sc-fade bg-muted-foreground", box && box.width < TALL ? "ml-6 h-3 w-[1.5px]" : "h-[1.5px] w-10")} style={wait(150)} />
              <div ref={model} className="sc-fade flex items-center gap-2 rounded-lg border-[1.5px] border-muted-foreground bg-card px-3 py-1.5 font-semibold" style={wait(300)}><CpuIcon aria-hidden="true" className="size-5" strokeWidth={1.8} />Embedding model</div>
            </>
          ) : null}
        </div>
      ) : null}
      {t.note ? <div className="absolute inset-x-4 bottom-2"><Note ms={600}>{t.note}</Note></div> : null}
    </div>
  );
}

/** The pages that stand closest to a question on the map, the right one among them. */
export const nearest = (q: number) => {
  const { at, right } = QUESTIONS[q]!, far = (p: (typeof PAGES)[number]) => Math.hypot(p.at[0] - at[0], p.at[1] - at[1]);
  return [...new Set([right, ...[...PAGES].sort((a, b) => far(a) - far(b)).map((p) => p.id)])].slice(0, 4);
};

/** All pages with their names, to pick the one where a question will land. */
export function Pick({ q, onPick, target }: { q?: number; target: number; onPick?: (page: string) => void }) {
  const holder = useRef<HTMLDivElement>(null);
  const box = useBox(holder, FIRST);
  useCalm(holder, box);
  const right = QUESTIONS[target]!.right;
  // The place of the question is kept free before the answer too, so that no name moves.
  // A low phone picture can't hold names next to their points. After the answer, it moves closer and names only the right page.
  const answered = q !== undefined;
  const l = useMemo(() => {
    if (!box) return null;
    const narrow = box.width < TALL, few = narrow && answered;
    return mapLayout({ width: box.width, height: box.height - FOOT, top: 24 }, few ? [right] : PAGES.map((p) => p.id), target, [right], narrow && !few ? 12.5 : 15, few ? nearest(target) : undefined);
  }, [box, target, right, answered]);
  return (
    <div ref={holder} data-early={box ? undefined : ""} className="relative h-full overflow-hidden text-base">
      {box && l ? (
        <svg viewBox={`0 0 ${box.width} ${box.height}`} role="img" className="absolute inset-0 size-full font-sans" aria-label="A map of all help pages. Pages with a similar meaning are close together.">
          {q === undefined ? null : <line pathLength={1} x1={l.q!.x} y1={l.q!.y} x2={l.dots[pageAt(right)]!.x} y2={l.dots[pageAt(right)]!.y} strokeWidth="2" className="sc-line stroke-meaning" style={wait(600)} />}
          {PAGES.map((p, i) => {
            const dot = l.dots[i]!, name = l.names.get(p.id), found = q !== undefined && p.id === right;
            return (
              <g key={p.id} data-page={p.id} style={move(dot)} onClick={onPick ? () => onPick(p.id) : undefined} className={cn(onPick && "group cursor-pointer")}>
                {onPick ? <circle r="15" fill="transparent" /> : null}
                <circle r="5.5" className={cn(found ? "fill-meaning" : "fill-muted-foreground", onPick && "group-hover:fill-primary-ink")} />
                {name ? <text x={name.x - dot.x} y={name.y - dot.y} dy="0.35em" textAnchor={name.anchor} fontSize={l.size} className={cn("sp-halo", found ? "fill-foreground font-semibold" : "fill-muted-foreground", onPick && "fill-foreground group-hover:fill-primary-ink group-hover:underline")}>{name.text}</text> : null}
              </g>
            );
          })}
          {q === undefined ? null : <g style={move(l.q!)}><g className="map-land"><circle r="8.5" className="fill-meaning stroke-panel" strokeWidth="2" /><Label layout={l} /></g></g>}
        </svg>
      ) : null}
      <div className="absolute inset-x-4 bottom-2"><Note>Each point is one help page. {SHARE}</Note></div>
    </div>
  );
}

/** The measured picture for a question that the reader chose. */
export function Measured({ q, names }: { q: number; names: string[] }) {
  const holder = useRef<HTMLDivElement>(null);
  const box = useBox(holder, FIRST);
  const l = useMemo(() => box && fanLayout({ width: box.width, height: box.height - 8, top: 12 }, q, names, true), [box, q, names]);
  useCalm(holder, box);
  const { right, firstId } = QUESTIONS[q]!;
  return (
    <div ref={holder} data-early={box ? undefined : ""} className="relative min-h-0 flex-1 overflow-hidden text-base">
      {box && l ? (
        <svg viewBox={`0 0 ${box.width} ${box.height}`} role="img" className="absolute inset-0 size-full font-sans" aria-label="The query and the help pages at their measured distance from it.">
          <Points key={q} layout={l} names={names} lines={names} scores good={right === firstId ? undefined : right} />
        </svg>
      ) : null}
    </div>
  );
}
