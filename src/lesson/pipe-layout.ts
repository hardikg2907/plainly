import type { NodeId, Pipe } from "@/content/types";

/** `tall` has the icon above the name, `slim` has it at the side. */
export interface Spot { x: number; y: number; w: number; h: number; look: "tall" | "slim" }
export type Spots = Partial<Record<NodeId, Spot>>;
export interface Layout { width: number; height: number; at: Spots; narrow: boolean }

export const NAMES: Record<NodeId, string> = {
  question: "Question", rewrite: "Rewrite", read: "Read the files", pages: "Help pages", cut: "Cut into pieces", search: "Search", meaning: "Vector search", keyword: "Keyword search",
  join: "Join", prompt: "Prompt", model: "Model", answer: "Answer", test: "Test set",
};

const NARROW = 540;
type Column = { ids: NodeId[]; weight: number };

/** Splits a row into columns and gives each box its place. Two searches share the place of the one that they replace. */
function row(at: Spots, columns: Column[], width: number, gap: number, top: number, h: number, look: Spot["look"]) {
  const unit = (width - gap * (columns.length - 1)) / columns.reduce((a, c) => a + c.weight, 0);
  let left = 0;
  for (const { ids, weight } of columns) {
    const w = unit * weight, x = left + w / 2;
    for (const n of ids) {
      if (n === "meaning" || n === "keyword") {
        const half = (h - 8) / 2;
        at[n] = { x, y: top + (n === "meaning" ? half / 2 : h - half / 2), w, h: half, look: "slim" };
      } else at[n] = { x, y: top + h / 2, w, h, look };
    }
    left += w + gap;
  }
}

/**
 * The place of each box of a lesson, in pixels. `used` holds all boxes of the lesson, so a box never moves when another one arrives.
 * The question goes along the main row. What is prepared before it, the files, the pages, the cut and the test set, stands in a slim row above.
 */
export function layoutOf(used: NodeId[], width: number, short = false, notes = false): Layout {
  const has = (...ids: NodeId[]) => ids.filter((n) => used.includes(n));
  const at: Spots = {};
  const search: Column = { ids: has("search", "meaning", "keyword"), weight: used.includes("keyword") ? 1.5 : 1 };
  const column = (n: NodeId): Column => ({ ids: has(n), weight: 1 });
  const all = [column("question"), column("rewrite"), search, column("join"), column("prompt"), column("model"), column("answer")].filter((c) => c.ids.length);
  const narrow = width < NARROW, rows = narrow && all.length > 4 ? [all.slice(0, -3), all.slice(-3)] : [all];
  const slim = narrow || short ? 46 : 56, tall = narrow ? 76 : short ? 84 : 104;
  const gap = narrow ? 12 : all.length > 5 ? Math.min(22, width * 0.026) : Math.min(26, width * 0.036), between = narrow ? 24 : short ? 22 : 32;
  const above = has("read", "pages", "cut", "test").length > 0;

  let y = 1 + (above ? slim + between : 0);
  const main = y;
  rows.forEach((columns, i) => {
    // The first row keeps three places on a phone, so its boxes are as wide as the ones under it.
    const filled = narrow && rows.length > 1 && i === 0 && columns.length < 3 ? [...columns, { ids: [], weight: 1 }] : columns;
    row(at, filled, width, gap, y, tall, "tall");
    y += tall + (i < rows.length - 1 ? between + (notes ? 10 : 0) : 0);
  });
  const over = (n: NodeId, below: NodeId | undefined) => {
    const b = below && at[below];
    if (b && used.includes(n)) at[n] = { x: b.x, y: main - between - slim / 2, w: b.w, h: slim, look: "slim" };
  };
  const first = has("search", "meaning")[0];
  over("cut", first);
  over("pages", used.includes("cut") ? "question" : first);
  // No lesson shows the reading of files and the cut together, because both need the place above the question.
  over("read", "question");
  over("test", "join");
  return { width, height: y + 1 + (notes ? 24 : 0), at, narrow };
}

/** The boxes of a lesson that are not there yet. The two searches replace the single one, so they are never missing next to it. */
export function missing(show: NodeId[], used: NodeId[]) {
  const split = show.includes("meaning") || show.includes("keyword");
  return used.filter((n) => !show.includes(n) && !(split ? n === "search" : show.includes("search") && (n === "meaning" || n === "keyword")));
}

/** Points along a line from `line()`, for a dot that travels on it. */
export function pointsOn(d: string, steps = 10): { x: number; y: number }[] {
  const [x0 = 0, y0 = 0, ...rest] = (d.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
  if (d.includes("V")) return [{ x: x0, y: y0 }, { x: x0, y: rest[0]! }];
  if (d.includes("H")) return [{ x: x0, y: y0 }, { x: rest[0]!, y: y0 }];
  const [x1 = 0, y1 = 0, x2 = 0, y2 = 0, x3 = 0, y3 = 0] = rest;
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps, u = 1 - t;
    const mix = (a: number, b: number, c: number, e: number) => u ** 3 * a + 3 * u * u * t * b + 3 * u * t * t * c + t ** 3 * e;
    return { x: mix(x0, x1, x2, x3), y: mix(y0, y1, y2, y3) };
  });
}

/** Which box hands something to which. */
export function edges(show: NodeId[]): [NodeId, NodeId][] {
  const has = (n: NodeId) => show.includes(n);
  const first = (...ids: NodeId[]) => ids.find(has);
  const searches = (["search", "meaning", "keyword"] as const).filter(has);
  const after = first("prompt", "model", "answer");
  const out: [NodeId, NodeId][] = [];

  const source = first("cut", "pages", "read");
  if (has("read") && has("pages")) out.push(["read", "pages"]);
  if (has("pages") && has("cut")) out.push(["pages", "cut"]);
  // The pieces enter the upper search box, so the line never crosses the other one.
  const target = searches[0] ?? first("join", "prompt", "model");
  if (source && target) out.push([source, target]);
  if (has("question")) {
    const from = has("rewrite") ? "rewrite" : "question";
    if (has("rewrite")) out.push(["question", "rewrite"]);
    for (const s of searches) out.push([from, s]);
    const next = searches.length ? undefined : first("join", "prompt", "model", "answer");
    if (next) out.push([from, next]);
  }
  const join = has("join") ? "join" : after;
  for (const s of searches) if (join) out.push([s, join]);
  const chain = (["join", "prompt", "model", "answer"] as const).filter(has);
  chain.slice(1).forEach((n, i) => out.push([chain[i]!, n]));
  const tested = first("join", "search", "meaning");
  if (has("test") && tested) out.push(["test", tested]);
  return out;
}

export function line(a: Spot, b: Spot) {
  if (b.x - b.w / 2 >= a.x + a.w / 2 + 4) {
    const x1 = a.x + a.w / 2, x2 = b.x - b.w / 2, mid = (x1 + x2) / 2;
    // A curve with no step to the side measures wrongly in Chrome, and then the draw animation hides most of it.
    return a.y === b.y ? `M${x1} ${a.y} H${x2}` : `M${x1} ${a.y} C${mid} ${a.y} ${mid} ${b.y} ${x2} ${b.y}`;
  }
  const down = b.y > a.y ? 1 : -1;
  const y1 = a.y + (down * a.h) / 2, y2 = b.y - (down * b.h) / 2, mid = (y1 + y2) / 2;
  return a.x === b.x ? `M${a.x} ${y1} V${y2}` : `M${a.x} ${y1} C${a.x} ${mid} ${b.x} ${mid} ${b.x} ${y2}`;
}

export function describe(pipe: Pipe, not: NodeId[] = []) {
  const boxes = pipe.show.map((n) => {
    const note = pipe.notes?.[n];
    return note ? `${NAMES[n]} (${note.t})` : NAMES[n];
  });
  return `Diagram of the system: ${boxes.join(", ")}.${not.length ? ` Not there yet: ${not.map((n) => NAMES[n]).join(", ")}.` : ""}${pipe.focus ? ` ${NAMES[pipe.focus]} is marked.` : ""}`;
}
