/** A small made-up map with links, for the picture of an index. The walk on it is real: it runs the same steps as an HNSW search. */
export interface Dot { x: number; y: number; big: boolean }
export type Link = [number, number];
export const WIDTH = 640, HEIGHT = 292;
const COLUMNS = 14, ROWS = 6, EDGE = 20;

const far = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
const nearest = (ids: number[], dots: Dot[], to: { x: number; y: number }) => [...ids].sort((a, b) => far(dots[a]!, to) - far(dots[b]!, to));
const same = (a: Link, b: Link) => (a[0] === b[0] && a[1] === b[1]) || (a[0] === b[1] && a[1] === b[0]);

function linksOf(ids: number[], dots: Dot[], each: number) {
  const out: Link[] = [];
  for (const i of ids) for (const j of nearest(ids, dots, dots[i]!).slice(1, each + 1)) if (!out.some((l) => same(l, [i, j]))) out.push([i, j]);
  return out;
}
/** Goes to the neighbour that is closest to the goal, until no neighbour is closer. `seen` holds every point that was compared. */
export function walk(from: number, links: Link[], dots: Dot[], goal: { x: number; y: number }) {
  const path = [from], seen = new Set([from]);
  for (let at = from; ; ) {
    const next = links.filter((l) => l.includes(at)).map(([a, b]) => (a === at ? b : a));
    next.forEach((n) => seen.add(n));
    const best = nearest(next, dots, goal)[0];
    if (best === undefined || far(dots[best]!, goal) >= far(dots[at]!, goal)) return { path, seen };
    path.push((at = best));
  }
}

export function build(seed = 9563) {
  let s = seed;
  const random = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const w = (WIDTH - 2 * EDGE) / COLUMNS, h = (HEIGHT - 2 * EDGE) / ROWS;
  const dots: Dot[] = Array.from({ length: COLUMNS * ROWS }, (_, i) => ({
    x: Math.round(EDGE + w * ((i % COLUMNS) + 0.18 + 0.64 * random())), y: Math.round(EDGE + h * (Math.floor(i / COLUMNS) + 0.18 + 0.64 * random())),
    big: (i % COLUMNS) % 4 === 1 && Math.floor(i / COLUMNS) % 2 === ((i % COLUMNS) % 8 === 1 ? 0 : 1),
  }));
  const all = dots.map((_, i) => i), few = all.filter((i) => dots[i]!.big);
  const goal = { x: 556, y: 202 };
  const long = linksOf(few, dots, 2);
  const start = nearest(few, dots, { x: 0, y: 0 })[0]!;
  const top = walk(start, long, dots, goal);
  let short = linksOf(all, dots, 3);
  const low = walk(top.path.at(-1)!, short, dots, goal);
  // One close point has links only to points that the walk never meets.
  const close = nearest(all, dots, goal);
  const missed = close.slice(1, 4).find((i) => !low.path.includes(i) && !dots[i]!.big)!;
  short = short.filter((l) => !(l.includes(missed) && (low.seen.has(l[0]) && low.seen.has(l[1]))));
  if (missed !== undefined && !short.some((l) => l.includes(missed))) short.push([missed, close.find((i) => !low.seen.has(i) && i !== missed)!]);
  return { dots, goal, long, short, start, top, low: walk(top.path.at(-1)!, short, dots, goal), close, missed };
}
