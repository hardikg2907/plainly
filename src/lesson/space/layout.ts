import { PAGES, QUESTIONS } from "./space.data";

export type Box = [left: number, top: number, right: number, bottom: number];
export type Anchor = "start" | "middle" | "end";
export interface Name { id: string; text: string; x: number; y: number; anchor: Anchor; box: Box }
export interface Spot { x: number; y: number }
export interface Room { width: number; height: number; /** Kept free at the top, for the question and the model. */ top: number }
export interface Layout {
  dots: Spot[];
  q?: Spot;
  names: Map<string, Name>;
  /** The length of the way from the question to a page with the score 0. */
  scale: number;
  arcs: { value: number; path: string; x: number; y: number }[];
  /** The size of the names. */
  size: number;
  /** The fan opens downward. */
  tall: boolean;
}

export const TALL = 560;
/** The id of the question among the names. */
export const Q = "";
const DOT = 7, EDGE = 6, SMALLEST = 11, SHORT = 6;
/** The smallest size that reads well. It gets a long try, and only the narrowest phones go below it. */
const GOOD = 12;
const hits = (a: Box, b: Box) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
const dotBox = ({ x, y }: Spot, r = DOT): Box => [x - r, y - r, x + r, y + r];
/** A line as a row of small boxes, so that one check works for points, names and lines. */
export function lineBoxes(a: Spot, b: Spot): Box[] {
  const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 5));
  return Array.from({ length: n + 1 }, (_, i) => dotBox({ x: a.x + ((b.x - a.x) * i) / n, y: a.y + ((b.y - a.y) * i) / n }, 2.5));
}
/** On the generous side. Capitals and digits are wider than small letters. */
export const widthOf = (text: string, size: number) => [...text].reduce((a, ch) => a + (/[A-Z0-9]/.test(ch) ? 0.68 : 0.56), 0) * size;
const inside = (b: Box, w: number, h: number) => b[0] >= EDGE && b[2] <= w - EDGE && b[1] >= EDGE && b[3] <= h - EDGE;

/** How far a point is from a box. */
const gapOf = (b: Box, { x, y }: Spot) => Math.hypot(Math.max(b[0] - x, 0, x - b[2]), Math.max(b[1] - y, 0, y - b[3]));
/** A name belongs to the nearest point, so its own point must be clearly nearer than any other. */
export const owns = (b: Box, own: Spot, others: Spot[], by = 1) => others.every((o) => o === own || gapOf(b, o) > gapOf(b, own) + by);

/** Every place where a name can stand around its point, the best ones first. */
function places(id: string, at: Spot, text: string, size: number, below = false): Name[] {
  const w = widthOf(text, size), h = size * 1.25, out: Name[] = [];
  for (const gap of [12, 16, 22, 30, 40, 52]) {
    const right: [number, number, Anchor] = [gap, 0, "start"], under: [number, number, Anchor] = [0, gap + h / 2 - 4, "middle"];
    const all: [number, number, Anchor][] = [
      ...(below ? [under, right] : [right, under]), [-gap, 0, "end"], [0, -gap - h / 2 + 4, "middle"],
      [gap * 0.7, gap * 0.9, "start"], [gap * 0.7, -gap * 0.9, "start"], [-gap * 0.7, gap * 0.9, "end"], [-gap * 0.7, -gap * 0.9, "end"],
    ];
    for (const [dx, dy, anchor] of all) {
      const x = at.x + dx, y = at.y + dy, left = anchor === "start" ? x : anchor === "end" ? x - w : x - w / 2;
      out.push({ id, text, x, y, anchor, box: [left, y - h / 2, left + w, y + h / 2] });
    }
  }
  return out;
}

const sizeOf = (width: number) => (width < TALL ? 15 : 17);
const pageAt = (id: string) => PAGES.findIndex((p) => p.id === id);
/** A narrow picture has no room for the kind of a product. */
export const nameOn = (id: string, width: number) => { const { name } = PAGES[pageAt(id)]!; return width < TALL ? name.replace(/^SKU-(\d+) (desk|floor) lamp$/, "lamp $1") : name; };

/** Pages and texts at their places on a flat map. It is only roughly right, so it shows neighbours and never compares. */
export function mapLayout({ width, height, top }: Room, names: string[], q?: number, lines: string[] = [], size = sizeOf(width), near?: string[]): Layout {
  const side = width < TALL ? 18 : 36, bottom = 34;
  const on = ([x, y]: readonly [number, number]): Spot => ({ x: side + x * (width - 2 * side), y: top + 14 + y * (height - top - bottom - 14) });
  let dots = PAGES.map((p) => on(p.at)), point = q === undefined ? undefined : on(QUESTIONS[q]!.at);
  if (near && point) {
    // Close points get room: the pages that matter fill the picture, and the rest may fall outside it.
    const shown = [point, ...near.map((id) => dots[pageAt(id)]!)], xs = shown.map((s) => s.x), ys = shown.map((s) => s.y);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const zoom = Math.min((width * 0.4) / Math.max(1, x1 - x0), (height - top - bottom - 20) / Math.max(1, y1 - y0));
    const move = (s: Spot): Spot => {
      const x = width / 2 + (s.x - (x0 + x1) / 2) * zoom, y = (top + height - bottom) / 2 + (s.y - (y0 + y1) / 2) * zoom;
      return x > EDGE && x < width - EDGE && y > EDGE && y < height - EDGE ? { x, y } : { x: -99, y: -99 };
    };
    dots = dots.map(move);
    point = move(point);
  }
  const taken = [...dots.map((d) => dotBox(d)), ...(point ? [dotBox(point, 10), ...lines.flatMap((id) => lineBoxes(point, dots[pageAt(id)]!))] : [])];
  const wanted = [...(point ? [{ id: Q, at: point, text: "The question" }] : []), ...names.map((id) => ({ id, at: dots[pageAt(id)]!, text: nameOn(id, width) }))];
  const all = point ? [...dots, point] : dots;
  let placed = placeNames(wanted, taken, width, height, size, all);
  // A small phone gets slightly smaller names before one of them is left out.
  while (placed.size < wanted.length && size > SMALLEST) placed = placeNames(wanted, taken, width, height, --size, all);
  return { dots, q: point, names: placed, scale: 0, arcs: [], size, tall: width < TALL };
}

/** Puts each name at the first free place around its point. A name without a free place goes first in the next try. */
function placeNames(wanted: { id: string; at: Spot; text: string }[], taken: Box[], width: number, height: number, size: number, points: Spot[]) {
  let order = [...wanted].sort((a, b) => Number(b.id === Q) - Number(a.id === Q) || b.text.length - a.text.length), best = new Map<string, Name>();
  for (let i = 0; i < 40; i++) {
    const now = new Map<string, Name>(), failed: typeof wanted = [];
    for (const w of order) {
      const free = places(w.id, w.at, w.text, size).filter((n) => inside(n.box, width, height) && ![...taken, ...[...now.values()].map((x) => x.box)].some((b) => hits(n.box, b)));
      // A long list leaves a name out before it puts one next to the wrong point. A short one keeps them all.
      const name = w.id === Q ? free[0] : free.find((n) => owns(n.box, w.at, points)) ?? (wanted.length > SHORT ? undefined : free[0]);
      if (name) now.set(w.id, name);
      else failed.push(w);
    }
    if (now.size > best.size) best = now;
    if (!failed.length) break;
    order = [...failed, ...order.filter((w) => !failed.includes(w))];
  }
  return best;
}

const rad = (deg: number) => (deg * Math.PI) / 180;
const FIRST = [0, -9, 9, -16, 16, -23, 23, -30, 30, -37, 37, -44, 44, 4, -4, 12, -12, 20, -20, 27, -27];
const TICKS = [0.75, 0.5, 0.25, 0];
/** In a lower picture, the numbers of the scale would stand on each other. */
const LOW = 190;

/**
 * The pages at their measured distance from one question: 1 minus the score, times `scale`. Only the direction is free.
 * It goes first to the pages that get a name. `names` holds all of them for this question, so that no point moves when a name appears.
 */
export function fanLayout(room: Room, q: number, names: string[], withScores: boolean, size = sizeOf(room.width)): Layout {
  const { width, height, top } = room, tall = width < TALL, { scores } = QUESTIONS[q]!;
  const point: Spot = tall ? { x: width / 2, y: top + 12 } : { x: 42 + widthOf("The question", size), y: top + (height - top) / 2 };
  const scale = tall ? height - point.y - 42 : width - point.x - 48;
  const half = tall ? width / 2 - 16 : (height - top) / 2 - 20;
  const at = (length: number, angle: number): Spot => (tall ? { x: point.x + length * Math.sin(angle), y: point.y + length * Math.cos(angle) } : { x: point.x + length * Math.cos(angle), y: point.y + length * Math.sin(angle) });
  const length = (i: number) => (1 - scores[i]!) * scale;
  /** The largest angle where a point at this distance is still in the picture. */
  const limit = (l: number, room = half) => Math.min(rad(tall ? 62 : 78), Math.asin(Math.min(1, room / l)));

  const question: Name = tall ? { id: Q, text: "The question", x: point.x + 16, y: point.y, anchor: "start", box: [point.x + 14, point.y - size * 0.62, point.x + 16 + widthOf("The question", size), point.y + size * 0.62] }
    : { id: Q, text: "The question", x: point.x - 16, y: point.y, anchor: "end", box: [point.x - 16 - widthOf("The question", size), point.y - size * 0.62, point.x - 14, point.y + size * 0.62] };
  const arcs = (scale < LOW ? [0.5, 0] : TICKS).map((value) => {
    const l = (1 - value) * scale, a = limit(l, half + 14), from = at(l, -a), to = at(l, a), mark = at(l, limit(l, half - 6));
    return { value, path: `M${from.x} ${from.y}A${l} ${l} 0 0 ${tall ? 0 : 1} ${to.x} ${to.y}`, x: mark.x, y: mark.y };
  });
  const ticks = arcs.map((a): Box => [a.x - 17, a.y - 11, a.x + 17, a.y + 11]);

  const order = names.map(pageAt).sort((a, b) => scores[b]! - scores[a]!);
  const spots = new Map<number, { dot: Spot; name: Name; line: Box[] }>();
  const free = (dot: Spot, name: Name, line: Box[]) => {
    if (!inside(name.box, width, height - 24) || [question.box, ...ticks, ...line].some((b) => hits(name.box, b)) || ticks.some((b) => hits(b, dotBox(dot))) || line.some((b) => hits(b, question.box))) return false;
    return [...spots.values()].every((s) => !hits(name.box, s.name.box) && !hits(name.box, dotBox(s.dot)) && !hits(s.name.box, dotBox(dot)) && !hits(dotBox(dot, 9), dotBox(s.dot, 9))
      && !line.some((b) => hits(b, s.name.box)) && !s.line.some((b) => hits(b, name.box)) && !line.some((b) => hits(b, dotBox(s.dot))) && !s.line.some((b) => hits(b, dotBox(dot))));
  };
  // Two or three names spread out. A single one goes straight ahead.
  const lead = (k: number) => (order.length === 1 ? 0 : (k % 2 ? 1 : -1) * 9);
  // Without a limit, five long names in a small picture take seconds. Smaller names fit sooner.
  let tries = size > GOOD ? 3000 : 300000;
  const place = (k: number): boolean => {
    const i = order[k];
    if (i === undefined) return true;
    const text = nameOn(PAGES[i]!.id, width) + (withScores ? ` ${scores[i]!.toFixed(2)}` : ""), l = length(i);
    for (const turn of FIRST) {
      const angle = rad(lead(k) + turn);
      if (Math.abs(angle) > limit(l)) continue;
      const dot = at(l, angle), line = lineBoxes(point, dot);
      const near = places(PAGES[i]!.id, dot, text, size, tall).slice(0, 16), others = [point, ...[...spots.values()].map((s) => s.dot)];
      // The smallest size drops the preference: it only has to fit.
      for (const name of size > SMALLEST ? [...near.filter((n) => owns(n.box, dot, others)), ...near.filter((n) => !owns(n.box, dot, others))] : near) {
        if (--tries < 0) return false;
        if (!free(dot, name, line)) continue;
        spots.set(i, { dot, name, line });
        if (place(k + 1)) return true;
        spots.delete(i);
      }
    }
    return false;
  };
  if (!place(0) && size > SMALLEST) return fanLayout(room, q, names, withScores, size - 1);

  const taken: Box[] = [question.box, ...ticks, ...[...spots.values()].flatMap((s) => [s.name.box, dotBox(s.dot, 12), ...s.line])];
  const dots: Spot[] = [];
  PAGES.forEach((_, i) => { if (spots.has(i)) dots[i] = spots.get(i)!.dot; });
  const others = PAGES.map((_, i) => i).filter((i) => !spots.has(i)).sort((a, b) => scores[b]! - scores[a]!);
  others.forEach((i, k) => {
    const l = length(i), most = limit(l), tries = Array.from({ length: 120 }, (_, n) => at(l, most * (2 * (((k + 1) * 0.618 + n * 0.0837) % 1) - 1)));
    const gapTo = (s: Spot, boxes: Box[]) => Math.min(...boxes.map((b) => Math.max(b[0] - s.x, s.x - b[2], b[1] - s.y, s.y - b[3])));
    // Without a free place, two points may touch before a point touches a name.
    const room = (s: Spot) => Math.min(gapTo(s, taken), gapTo(s, others.slice(0, k).map((n) => dotBox(dots[n]!, 1))));
    const clear = (s: Spot) => [...spots.values()].every((n) => owns(n.name.box, n.dot, [s]));
    const dot = tries.find((s) => room(s) >= 12 && clear(s)) ?? tries.reduce((a, b) => (room(b) > room(a) ? b : a));
    dots[i] = dot;
  });
  const out: Layout = { dots, q: point, names: new Map([[Q, question], ...[...spots].map(([, s]) => [s.name.id, s.name] as const)]), scale, arcs, size, tall };
  // A very small picture can leave no free place for a point without a name. Smaller names make room.
  return size > SMALLEST && clashes(out, names).length ? fanLayout(room, q, names, withScores, size - 1) : out;
}

/** Every name that lies on a point, a line or another name. The tests want an empty list. */
export function clashes(l: Layout, lines: string[] = []) {
  const names = [...l.names.values()], out: string[] = [];
  for (const [n, a] of names.entries()) {
    l.dots.forEach((d, i) => { if (hits(a.box, dotBox(d, 5.5))) out.push(`${a.text} on ${PAGES[i]!.name}`); });
    if (l.q && hits(a.box, dotBox(l.q, 9))) out.push(`${a.text} on the question`);
    if (l.q) for (const id of lines) if (lineBoxes(l.q, l.dots[pageAt(id)]!).some((b) => hits(b, a.box))) out.push(`${a.text} on the line to ${id}`);
    for (const b of names.slice(n + 1)) if (hits(a.box, b.box)) out.push(`${a.text} on ${b.text}`);
  }
  return out;
}
