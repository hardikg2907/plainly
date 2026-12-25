/** A small made-up map with links, for the pictures of an index. The searches on it are real: they run the same steps as an HNSW search. */
export interface Dot { x: number; y: number; /** It also stands on the upper layer. */ big: boolean }
export type Link = [number, number];
type Place = { x: number; y: number };
export const WIDTH = 640, HEIGHT = 292;
const COLUMNS = 14, ROWS = 6, EDGE = 20, EACH = 3;

const far = (a: Place, b: Place) => Math.hypot(a.x - b.x, a.y - b.y);
const nearest = (ids: number[], dots: Dot[], to: Place) => [...ids].sort((a, b) => far(dots[a]!, to) - far(dots[b]!, to));

/** Each point gets links to the closest others. A link goes both ways. */
function linksOf(ids: number[], dots: Dot[], each: number) {
  const out = new Map<string, Link>();
  for (const i of ids) for (const j of nearest(ids, dots, dots[i]!).slice(1, each + 1)) out.set([i, j].sort((a, b) => a - b).join(), [i, j]);
  return [...out.values()];
}
export const neighbours = (at: number, links: Link[]) => links.filter((l) => l.includes(at)).map(([a, b]) => (a === at ? b : a));

/** One step: the neighbours of `from` are compared, and `list` holds the best points after it, the closest one first. */
export interface Step { from: number; fresh: number[]; list: number[] }
/**
 * Search in one layer, algorithm 2 of the HNSW paper. It keeps a list of the best points with room for `room`, and always goes on from the closest one
 * whose neighbours it has not looked at. It stops when it has looked at the neighbours of every point in the list.
 */
export function search(start: number, links: Link[], dots: Dot[], goal: Place, room: number) {
  const seen = new Set([start]), done = new Set<number>(), steps: Step[] = [];
  let list = [start];
  for (;;) {
    const from = list.find((i) => !done.has(i));
    if (from === undefined) return { steps, list, seen, path: steps.map((s) => s.from) };
    done.add(from);
    const fresh = neighbours(from, links).filter((n) => !seen.has(n));
    fresh.forEach((n) => seen.add(n));
    list = nearest([...list, ...fresh], dots, goal).slice(0, room);
    steps.push({ from, fresh, list });
  }
}

/** The room of the short and of the longer list in the pictures. */
export const SHORT_LIST = 3, LONG_LIST = 6;
export function build(seed = 3410, goal: Place = { x: 470, y: 110 }) {
  let s = seed;
  const random = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const w = (WIDTH - 2 * EDGE) / COLUMNS, h = (HEIGHT - 2 * EDGE) / ROWS;
  const dots: Dot[] = Array.from({ length: COLUMNS * ROWS }, (_, i) => ({
    x: Math.round(EDGE + w * ((i % COLUMNS) + 0.18 + 0.64 * random())), y: Math.round(EDGE + h * (Math.floor(i / COLUMNS) + 0.18 + 0.64 * random())), big: false,
  }));
  // Chance decides which points stand on the upper layer too, as in a real index.
  for (const d of dots) d.big = random() < 0.14;
  const all = dots.map((_, i) => i), few = all.filter((i) => dots[i]!.big);
  const long = linksOf(few, dots, 2), short = linksOf(all, dots, EACH);
  const start = nearest(few, dots, { x: 0, y: 0 })[0]!;
  const top = search(start, long, dots, goal, 1), landing = top.list[0]!;
  return {
    dots, goal, long, short, start, top, landing, close: nearest(all, dots, goal),
    /** The walk with short links only, from the same start. */
    slow: search(start, short, dots, goal, 1),
    one: search(landing, short, dots, goal, 1), few: search(landing, short, dots, goal, SHORT_LIST), many: search(landing, short, dots, goal, LONG_LIST),
  };
}
