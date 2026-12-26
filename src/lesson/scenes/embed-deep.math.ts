/** The small sums of the lesson, its made-up numbers, and where each name stands on a grid. */
export type Point = [number, number];
export const dot = (a: number[], b: number[]) => a.reduce((sum, x, i) => sum + x * b[i]!, 0);
export const length = (a: number[]) => Math.sqrt(dot(a, a));
export const cosine = (a: number[], b: number[]) => dot(a, b) / (length(a) * length(b));
export const pairs = (n: number) => (n * (n - 1)) / 2;
/** Two decimals. A rounded sum can leave a tiny number under zero, and that one is zero. */
export const score = (x: number) => x.toFixed(2).replace("-0.00", "0.00").replace("-", "−");
export const angleOf = ([x, y]: Point) => (Math.atan2(y, x) * 180) / Math.PI;
export const pointAt = (angle: number, far: number): Point => [far * Math.cos((angle * Math.PI) / 180), far * Math.sin((angle * Math.PI) / 180)];

/** The made-up lists of the lesson. */
export const Q: Point = [4, 3];
export const PAGE: Point = [3, 4];
export const LONG: Point = [6, 8];
/** The arrow of the page after the reader turned it `turn` degrees away from the question. */
export const turned = (turn: number) => pointAt(angleOf(Q) + turn, length(PAGE));
export const START = Math.round(angleOf(PAGE) - angleOf(Q));

/** From the paper Sentence-BERT. */
export const SENTENCES = 10_000;
export const HOURS = 65;
export const SECONDS = 5;
export const COMPARE = 0.01;

/** A name or a number in a plot. `x` and `y` are the place that the text stands next to, in units of the grid. */
export interface Label {
  id: string;
  x: number;
  y: number;
  /** Where the text goes from its place. */
  side: "right" | "left" | "above" | "below" | "on";
  lines: string[];
  tone?: "question" | "page" | "quiet";
  /** A score in a small box. */
  chip?: boolean;
  /** The name of the question or of a page, so it has that icon. */
  named?: boolean;
}
export interface Arrow {
  id: "q" | "page" | "long" | "other";
  angle: number;
  far: number;
  tone: "question" | "page" | "quiet";
  faded?: boolean;
  dashed?: boolean;
}
export interface Plot {
  view: { x: [number, number]; y: [number, number] };
  arrows: Arrow[];
  labels: Label[];
  /** Straight helper lines, and the arcs between two arrows. */
  legs: [Point, Point][];
  arcs: { from: number; to: number; radius: number }[];
  /** The mark of a right angle, at this angle of the question. */
  square?: number;
}

export const arrowTo = (id: Arrow["id"], [x, y]: Point, tone: Arrow["tone"], more?: Partial<Arrow>): Arrow => ({ id, angle: angleOf([x, y]), far: Math.hypot(x, y), tone, ...more });
export const list = ([x, y]: Point) => `[${x}, ${y}]`;

/** The grid of the example, from the beat that draws it (1) to the arrow that the reader turns (9). */
export function arrowsPlot(at: number, turn: number): Plot {
  // The turned arrow reaches 5 to the left and 3 down. Until then a closer view shows the arrows larger, in the same shape.
  const turning = at === 9, view: Plot["view"] = turning ? { x: [-7, 11.7], y: [-4.7, 10.4] } : { x: [-2.8, 11.3], y: [-1.4, 9.986] };
  const angle = turning ? angleOf(Q) + turn : angleOf(PAGE);
  const tip = turning ? turned(turn) : PAGE;
  const arrows = [arrowTo("q", Q, "question")];
  const labels: Label[] = [{ id: "q", x: 4.97, y: 2, side: "right", lines: ["Query", list(Q)], tone: "question", named: true }];
  if (at >= 4 && !turning) arrows.push(arrowTo("long", LONG, "page", { dashed: true, faded: at === 6 }));
  arrows.push({ id: "page", angle, far: length(PAGE), tone: "page", faded: at === 6 });
  if (turning) labels.push({ id: "p", x: Math.max(-4.9, tip[0]), y: tip[1] + (tip[1] >= -0.01 ? 0.55 : -0.2), side: tip[1] >= -0.01 ? "above" : "below", lines: ["Page"], tone: "page", named: true });
  else if (at !== 6) labels.push({ id: "p", x: 2.35, y: 5, side: "left", lines: ["Page", list(PAGE)], tone: "page", named: true });
  if (at >= 4 && at !== 6 && !turning) labels.push({ id: "long", x: 5.3, y: 8.8, side: "left", lines: ["Longer page", list(LONG)], tone: "page", named: true });
  const legs: Plot["legs"] = [];
  if (at === 6) {
    legs.push([[0, 0], [Q[0], 0]], [[Q[0], 0], Q]);
    labels.push({ id: "across", x: Q[0] / 2, y: -0.25, side: "below", lines: [`${Q[0]}`] });
    labels.push({ id: "up", x: Q[0] + 0.2, y: 0.45, side: "right", lines: [`${Q[1]}`] });
    labels.push({ id: "far", x: 2.85, y: 0.9, side: "on", lines: [`${length(Q)}`], tone: "question" });
  }
  const arcs = turning && turn ? [{ from: angleOf(Q), to: angle, radius: 2.7 }] : [];
  return { view, arrows, labels, legs, arcs: turning && turn === 90 ? [] : arcs, square: turning && turn === 90 ? angleOf(Q) : undefined };
}

// Made-up places for one step of a training: before, and after each small change.
export const TRAIN = {
  pair: [[0, 5], [0.8, 4.6]] as Point[],
  other: [[5, 0], [5.1, -1]] as Point[],
  /** After a change of the model, all three arrows stand a little differently. */
  model: { q: [3.8, 3.3] as Point, pair: [1.2, 4.6] as Point, other: [4.95, -1.5] as Point },
};
export const TEXTS = { q: ["My order has", "not arrived"], pair: ["Where is my", "package?"], other: ["How do I change", "my password?"] };

export function learnPlot(at: number): Plot {
  const view: Plot["view"] = { x: [-2.2, 12], y: [-2.9, 7.6] };
  const q = at === 4 ? TRAIN.model.q : Q;
  const pair = at === 4 ? TRAIN.model.pair : TRAIN.pair[at >= 1 ? 1 : 0]!;
  const other = at === 4 ? TRAIN.model.other : TRAIN.other[at >= 3 ? 1 : 0]!;
  const arrows = [arrowTo("q", q, "question"), arrowTo("page", pair, "question")];
  const labels: Label[] = [
    { id: "q", x: q[0] + 0.6, y: q[1] + 0.1, side: "right", lines: TEXTS.q, tone: "question" },
    { id: "p", x: pair[0] + 0.3, y: pair[1] + 0.4, side: "above", lines: TEXTS.pair, tone: "question" },
  ];
  const arcs: Plot["arcs"] = [];
  const between = (id: string, to: Point, radius: number, chip: number) => {
    const a = angleOf(Q), b = angleOf(to), [x, y] = pointAt((a + b) / 2, chip);
    arcs.push({ from: a, to: b, radius });
    labels.push({ id, x, y, side: "on", lines: [score(cosine(Q, to))], chip: true });
  };
  if (at < 2) between("s1", pair, 2.1, 3.75);
  if (at >= 2) {
    arrows.push(arrowTo("other", other, "quiet"));
    labels.push({ id: "o", x: other[0] + 0.5, y: other[1], side: "right", lines: TEXTS.other, tone: "quiet" });
    if (at < 4) between("s2", other, 2.3, 4.05);
  }
  return { view, arrows, labels, legs: [], arcs };
}
