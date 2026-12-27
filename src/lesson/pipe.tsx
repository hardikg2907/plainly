import { CheckIcon, ClipboardCheckIcon, CpuIcon, FilesIcon, FileTextIcon, type LucideIcon, MergeIcon, MessageSquareIcon, PencilLineIcon, ScanTextIcon, ScissorsIcon, SearchIcon, WaypointsIcon, WholeWordIcon } from "lucide-react";
import { type CSSProperties, useEffect, useRef } from "react";
import type { NodeId, Pipe } from "@/content/types";
import { SHORT, useMedia } from "@/lib/media";
import { cn } from "@/lib/utils";
import { describe, edges, layoutOf, line, missing, NAMES, pointsOn, type Spot } from "./pipe-layout";
import { readable, rem, useRoom } from "./use-room";
import "./scenes/scenes.css";

export const ICONS: Record<NodeId, LucideIcon> = {
  question: MessageSquareIcon, rewrite: PencilLineIcon, read: ScanTextIcon, pages: FilesIcon, cut: ScissorsIcon, search: SearchIcon, meaning: WaypointsIcon, keyword: WholeWordIcon,
  join: MergeIcon, prompt: FileTextIcon, model: CpuIcon, answer: CheckIcon, test: ClipboardCheckIcon,
};
const FILL: Partial<Record<NodeId, string>> = { meaning: "fill-meaning-soft stroke-meaning", keyword: "fill-keyword-soft stroke-keyword" };
const LINE: Partial<Record<NodeId, string>> = { meaning: "stroke-meaning", keyword: "stroke-keyword" };
const TONE = { ok: "fill-good", bad: "fill-bad", soft: "fill-muted-foreground" };
/** A laptop with little height gets lower boxes, so the closer look fits under them. */
export const useShort = () => useMedia(SHORT);

/** One leg of the ride. The list under the diagram uses the same time, so both arrive together. */
export const LEG = 330;
const delay = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

/** The dot that carries one question from box to box. It is gone when it arrives. */
function Ride({ legs }: { legs: string[] }) {
  const dot = useRef<SVGCircleElement>(null);
  const path = legs.join("|");
  useEffect(() => {
    const el = dot.current;
    if (!el || typeof el.animate !== "function" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const points = path.split("|").map((d) => pointsOn(d));
    const frames = points.flatMap((leg, i) => leg.map((p, k) => ({ transform: `translate(${p.x}px, ${p.y}px)`, opacity: 1, offset: (i + k / (leg.length - 1)) / points.length })));
    const ride = el.animate(frames, { duration: points.length * LEG, delay: 200 });
    return () => ride.cancel();
  }, [path]);
  return <circle ref={dot} r="6" className="fill-primary stroke-panel" strokeWidth="2" opacity="0" />;
}

/** Text in an SVG does not wrap, so a long name is cut at a space. The widths are estimates, on the generous side. */
function fit(name: string, spot: Spot, size: number, icon: number) {
  const wide = (s: string) => s.length * size * 0.545;
  const room = spot.w - 12;
  if (spot.look === "tall") return { lines: wide(name) <= room ? [name] : name.split(" "), icon: true };
  if (wide(name) + icon + 7 <= room) return { lines: [name], icon: true };
  if (spot.h < 46) return { lines: [name], icon: false };
  const cut = name.lastIndexOf(" ");
  const lines = [name.slice(0, cut), name.slice(cut + 1)];
  return { lines, icon: Math.max(...lines.map(wide)) + icon + 7 <= room };
}

function Box({ id, spot, away, focus, past, stop, scale }: { id: NodeId; spot: Spot; away?: boolean; focus?: boolean; past?: boolean; stop?: number; scale: number }) {
  const Icon = ICONS[id];
  const { x, y, w, h } = spot;
  const tall = spot.look === "tall", big = h > 90;
  const size = readable(tall ? (big && w > 100 ? 17 : w > 84 ? 16 : 14.5) : w > 118 ? 15 : 14, scale);
  const icon = tall ? (big ? 26 : 22) : 18;
  const { lines, icon: drawn } = fit(NAMES[id], spot, size, icon);
  const rect = { x: x - w / 2, y: y - h / 2, width: w, height: h, rx: 8, strokeWidth: 1.5 };
  const ink = focus ? "text-primary-foreground" : away ? "text-muted-foreground" : "text-foreground";
  const step = size * 1.2;
  const textWidth = Math.max(...lines.map((l) => l.length)) * size * 0.53;
  // The icon and the name stand in the middle of the box together.
  const group = icon + (big ? 10 : 6) + step * lines.length;
  const iconAt = tall ? { x: x - icon / 2, y: y - group / 2 } : { x: x - (textWidth + icon + 7) / 2, y: y - icon / 2 };
  const textAt = tall ? { x, y: y + group / 2 - step * lines.length } : { x: drawn ? iconAt.x + icon + 7 : x, y: y - (step * lines.length) / 2 };
  return (
    <>
      <rect {...rect} className={away ? "fill-panel stroke-control-border/55" : (FILL[id] ?? "fill-panel stroke-muted-foreground")} strokeDasharray={away ? "4 4" : undefined} />
      {past ? <rect {...rect} className="fill-primary-soft stroke-primary-ink" /> : null}
      {stop === undefined ? null : <rect {...rect} className="sc-fade fill-primary-soft stroke-primary-ink" style={delay(stop)} />}
      {away ? null : <rect {...rect} className={cn("sc-soft fill-primary stroke-primary", focus ? "opacity-100" : "opacity-0")} />}
      <g className={ink}>
        {drawn || tall ? <Icon {...iconAt} width={icon} height={icon} strokeWidth={1.7} /> : null}
        {lines.map((l, i) => (
          <text key={l} x={textAt.x} y={textAt.y + step * i + step * 0.77} textAnchor={tall || !drawn ? "middle" : "start"} fontSize={size} fill="currentColor" className="font-semibold">{l}</text>
        ))}
      </g>
    </>
  );
}

interface Props {
  pipe: Pipe;
  /** Boxes that the reader has already seen. Only the other ones move. Without it, nothing moves. */
  seen?: NodeId[];
  /** All boxes of the lesson. The ones that are not in `pipe` are drawn as missing. */
  used?: NodeId[];
  /** True when some moment of the lesson writes a note under a box, so the height never changes. */
  notes?: boolean;
  /** True where a low window has to bring the box in focus into view. */
  marked?: boolean;
}
/** The diagram that grows through a lesson. Keep it mounted between steps, so only new parts move. */
export function PipeDiagram({ pipe, seen = pipe.show, used = pipe.show, notes = false, marked = false }: Props) {
  const holder = useRef<HTMLDivElement>(null);
  const { width, scale } = useRoom(holder, 724);
  const { at, height, narrow } = layoutOf(used, width, useShort(), notes);
  const away = missing(pipe.show, used);
  const spot = (n: NodeId) => at[n]!;
  const isNew = (n: NodeId) => !seen.includes(n) && !away.includes(n);
  const legs = pipe.ride?.slice(1).map((b, i) => line(spot(pipe.ride![i]!), spot(b)));
  // Both searches read the same chunks. One frame says so, because a second line would have to cross the others.
  const pair = pipe.show.includes("meaning") && pipe.show.includes("keyword") && (at.cut || at.pages) ? [at.meaning!, at.keyword!] as const : undefined;

  return (
    <div ref={holder}>
      <svg style={{ width: rem(width), height: rem(height) }} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={describe(pipe, away)} className="block overflow-visible font-sans">
        <g fill="none" strokeWidth="1.5">
          {pair ? <rect x={pair[0].x - pair[0].w / 2 - 4} y={pair[0].y - pair[0].h / 2 - 4} width={pair[0].w + 8} height={pair[1].y + pair[1].h / 2 - (pair[0].y - pair[0].h / 2) + 8} rx="11" className="stroke-muted-foreground/70" /> : null}
          {edges([...pipe.show, ...away]).map(([a, b]) => {
            const check = a === "test", quiet = away.includes(a) || away.includes(b);
            return (
              <path key={`${a}-${b}`} d={line(spot(a), spot(b))} pathLength={check ? undefined : 1} strokeDasharray={check ? "4 4" : undefined}
                className={cn(quiet ? "stroke-control-border/55" : (pair && (a === "cut" || a === "pages") && b === "meaning" ? "stroke-muted-foreground/70" : LINE[a] ?? LINE[b] ?? "stroke-muted-foreground/70"), (isNew(a) || isNew(b)) && (check ? "sc-fade" : "sc-line"))} />
            );
          })}
        </g>
        {away.map((n) => <g key={n} data-node={n}><Box id={n} spot={spot(n)} scale={scale} away /></g>)}
        {pipe.show.map((n) => {
          const s = spot(n), note = pipe.notes?.[n];
          const split = (n === "meaning" || n === "keyword") && isNew(n);
          // A box in the slim row has a line under it, so its note stands beside it.
          const beside = s.look === "slim";
          // On a phone, the line to the lower row leaves this box downwards and to the left, so the note stands right of it.
          const right = !beside && edges(pipe.show).some(([a, b]) => a === n && spot(b).y > s.y + s.h);
          const stop = pipe.ride?.indexOf(n) ?? -1;
          return (
            <g key={n} data-node={n} data-now={marked && pipe.focus === n ? "" : undefined} className={cn(split ? "pipe-split" : isNew(n) && "pipe-grow")} style={split ? ({ "--from": n === "meaning" ? "24px" : "-24px" } as CSSProperties) : undefined}>
              <Box id={n} spot={s} scale={scale} focus={pipe.focus === n} past={pipe.past?.includes(n)} stop={stop < 0 ? undefined : 200 + stop * LEG} />
              {note ? (
                <text x={beside ? s.x + s.w / 2 + 10 : right ? s.x + 7 : s.x} y={beside ? s.y + 5 : s.y + s.h / 2 + (narrow ? 17 : 20)} textAnchor={beside || right ? "start" : "middle"}
                  // The outline in the colour of the panel keeps the note readable where a line passes under it.
                  fontSize={readable(14, scale)} paintOrder="stroke" strokeWidth="5" className={cn("stroke-panel font-medium", TONE[note.tone ?? "soft"])}>
                  {note.tone === "bad" ? "✕ " : note.tone === "ok" ? "✓ " : ""}{note.t}
                </text>
              ) : null}
            </g>
          );
        })}
        {legs ? <Ride legs={legs} /> : null}
      </svg>
    </div>
  );
}
