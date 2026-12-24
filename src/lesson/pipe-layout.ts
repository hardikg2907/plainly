import type { NodeId, Pipe } from "@/content/types";

export interface Spot { x: number; y: number; w: number }
export const BOX = 38;

// Every box has one place in each layout. A box that is not shown leaves its place empty.
export const WIDE: { width: number; height: number; at: Record<NodeId, Spot> } = {
  width: 680,
  height: 238,
  at: {
    pages: { x: 50, y: 24, w: 96 },
    cut: { x: 190, y: 24, w: 124 },
    meaning: { x: 190, y: 80, w: 126 },
    search: { x: 190, y: 126, w: 126 },
    keyword: { x: 190, y: 172, w: 126 },
    question: { x: 50, y: 126, w: 96 },
    join: { x: 318, y: 126, w: 80 },
    prompt: { x: 424, y: 126, w: 80 },
    model: { x: 528, y: 126, w: 80 },
    answer: { x: 633, y: 126, w: 90 },
    test: { x: 424, y: 212, w: 92 },
  },
};
export const NARROW: typeof WIDE = {
  width: 340,
  height: 330,
  at: {
    question: { x: 76, y: 24, w: 124 },
    pages: { x: 264, y: 24, w: 124 },
    cut: { x: 264, y: 86, w: 124 },
    meaning: { x: 88, y: 152, w: 140 },
    search: { x: 170, y: 152, w: 140 },
    keyword: { x: 252, y: 152, w: 140 },
    join: { x: 170, y: 220, w: 100 },
    test: { x: 292, y: 220, w: 92 },
    prompt: { x: 54, y: 288, w: 100 },
    model: { x: 170, y: 288, w: 100 },
    answer: { x: 286, y: 288, w: 100 },
  },
};

export const NAMES: Record<NodeId, string> = {
  question: "Question", pages: "Help pages", cut: "Cut into pieces", search: "Search", meaning: "Vector search", keyword: "Keyword search",
  join: "Join", prompt: "Prompt", model: "Model", answer: "Answer", test: "Test set",
};

/** Which visible box hands something to which. */
export function edges(show: NodeId[], at: Record<NodeId, Spot>): [NodeId, NodeId][] {
  const has = (n: NodeId) => show.includes(n);
  const first = (...ids: NodeId[]) => ids.find(has);
  const searches = (["search", "meaning", "keyword"] as const).filter(has);
  const after = first("prompt", "model", "answer");
  const out: [NodeId, NodeId][] = [];

  const source: NodeId | undefined = has("cut") ? "cut" : has("pages") ? "pages" : undefined;
  if (has("pages") && has("cut")) out.push(["pages", "cut"]);
  if (source) {
    // The pieces enter the nearest search box, so the line never crosses the other one.
    const distance = (n: NodeId) => Math.hypot(at[n].x - at[source].x, at[n].y - at[source].y);
    const target = [...searches].sort((a, b) => distance(a) - distance(b))[0] ?? first("join", "prompt", "model");
    if (target) out.push([source, target]);
  }
  if (has("question")) {
    for (const s of searches) out.push(["question", s]);
    const next = searches.length ? undefined : first("join", "prompt", "model", "answer");
    if (next) out.push(["question", next]);
  }
  const join = has("join") ? "join" : after;
  for (const s of searches) if (join) out.push([s, join]);
  const chain = (["join", "prompt", "model", "answer"] as const).filter(has);
  chain.slice(1).forEach((n, i) => out.push([chain[i]!, n]));
  const tested = first("join", "search", "meaning");
  if (has("test") && tested) out.push(["test", tested]);
  return out;
}

export function line(a: Spot, b: Spot, check = false) {
  const right = b.x - b.w / 2 >= a.x + a.w / 2 + 4;
  // The test line leaves sideways and turns up, so it stays clear of the other boxes.
  if (check && b.y < a.y && a.x > b.x) return `M${a.x - a.w / 2} ${a.y} Q${b.x} ${a.y} ${b.x} ${b.y + BOX / 2}`;
  if (check) return `M${a.x - a.w / 2} ${a.y} L${b.x + b.w / 2} ${b.y}`;
  if (right) {
    const x1 = a.x + a.w / 2, x2 = b.x - b.w / 2, mid = (x1 + x2) / 2;
    return `M${x1} ${a.y} C${mid} ${a.y} ${mid} ${b.y} ${x2} ${b.y}`;
  }
  const down = b.y > a.y ? 1 : -1;
  // A curve with no sideways step measures wrongly in Chrome, and then the draw animation hides most of it.
  if (a.x === b.x) return `M${a.x} ${a.y + (down * BOX) / 2} V${b.y - (down * BOX) / 2}`;
  const y1 = a.y + (down * BOX) / 2, y2 = b.y - (down * BOX) / 2, mid = (y1 + y2) / 2;
  return `M${a.x} ${y1} C${a.x} ${mid} ${b.x} ${mid} ${b.x} ${y2}`;
}

export function describe(pipe: Pipe) {
  const boxes = pipe.show.map((n) => {
    const note = pipe.notes?.[n];
    return note ? `${NAMES[n]} (${note.t})` : NAMES[n];
  });
  return `Diagram of the system: ${boxes.join(", ")}.${pipe.focus ? ` The panel below looks inside ${NAMES[pipe.focus]}.` : ""}`;
}
