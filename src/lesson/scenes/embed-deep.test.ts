import { describe, expect, it } from "vitest";
import { lesson as embed } from "@/content/lessons/embed";
import { LAMP, ROWS } from "./embed-deep.data";
import { arrowsPlot, cosine, dot, HOURS, type Label, LONG, learnPlot, length, PAGE, pairs, type Plot, type Point, pointAt, Q, score, SECONDS, SENTENCES, START, TRAIN, turned } from "./embed-deep.math";

type Box = { x0: number; x1: number; y0: number; y1: number };

const step = (id: string) => embed.steps.find((s) => s.id === id)!;
/** The text keeps a calculation on one line with spaces that do not break. */
const said = (id: string, beat: number) => { const s = step(id); return s.kind === "show" ? s.beats[beat]!.say.replaceAll("\u00a0", " ") : ""; };

describe("the numbers of the example", () => {
  it("are the ones that the text says", () => {
    expect(said("sum", 3)).toContain(`The result is ${dot(Q, PAGE)}.`);
    expect(said("length", 1)).toContain(`dot product is ${dot(Q, LONG)},`);
    expect(said("length", 2)).toContain(`this gives ${length(Q)}.`);
    expect(said("length", 3)).toContain(`${dot(Q, PAGE)} ÷ (${length(Q)} × ${length(PAGE)})`);
    expect(said("length", 3)).toContain(`${dot(Q, LONG)} ÷ (${length(Q)} × ${length(LONG)})`);
    expect(said("length", 3)).toContain(`Both give ${score(cosine(Q, PAGE))}.`);
    expect(score(cosine(Q, LONG))).toBe(score(cosine(Q, PAGE)));
    expect(step("sum-ask")).toMatchObject({ value: dot(Q, [0, 5]) });
    expect(step("length-ask")).toMatchObject({ value: cosine(Q, [0, 5]) });
    expect([dot(Q, PAGE), dot(Q, LONG), dot(Q, [0, 5]), score(cosine(Q, PAGE)), score(cosine(Q, [0, 5]))]).toEqual([24, 48, 15, "0.96", "0.60"]);
  });
  it("give the scores of the training step", () => {
    const scores = [TRAIN.pair[0]!, TRAIN.pair[1]!, TRAIN.other[0]!, TRAIN.other[1]!].map((p) => score(cosine(Q, p)));
    expect(scores).toEqual(["0.60", "0.73", "0.80", "0.67"]);
    [0, 1, 2, 3].forEach((beat) => expect(said("learn", beat)).toContain(scores[beat]));
  });
  it("turn the arrow of the page from the same way to the other way", () => {
    expect([0, 90, 180].map((turn) => score(cosine(Q, turned(turn))))).toEqual(["1.00", "0.00", "−1.00"]);
    expect(score(cosine(Q, turned(START)))).toBe(score(cosine(Q, PAGE)));
    turned(START).forEach((x, i) => expect(x).toBeCloseTo(PAGE[i]!, 1));
  });
  it("come from the paper and from the measured sentences", () => {
    expect(said("once", 0)).toContain(`${HOURS} hours`);
    expect(said("once", 1)).toContain(`${SECONDS} seconds for all ${SENTENCES.toLocaleString("en-US")}`);
    expect(step("together-ask")).toMatchObject({ then: [expect.stringContaining(pairs(SENTENCES).toLocaleString("en-US"))] });
    expect(said("opposite", 1)).toContain(`We tried ${ROWS.length} sentences`);
    expect(said("opposite", 1)).toContain(`For ${ROWS.filter((r) => r.opposite > r.same).length} of them`);
    expect(ROWS.filter((r) => r.lamp)).toHaveLength(1);
    expect(LAMP.opposite).toContain(" not ");
  });
});

/** The text of a name in units of the grid, with a generous width for one letter. */
const boxOf = (l: Label, text: number): Box => {
  const width = text * (0.56 * Math.max(...l.lines.map((t) => t.length)) + (l.named ? 1.3 : 0) + (l.chip ? 0.8 : 0));
  const height = text * 1.25 * l.lines.length;
  const x0 = l.side === "right" ? l.x : l.side === "left" ? l.x - width : l.x - width / 2;
  const y0 = l.side === "above" ? l.y : l.side === "below" ? l.y - height : l.y - height / 2;
  return { x0, x1: x0 + width, y0, y1: y0 + height };
};
/** Whether the line from `a` to `b` goes through the box. */
const crosses = (b: Box, [x, y]: Point, [x2, y2]: Point) => {
  let from = 0, to = 1;
  for (const [p, q] of [[x - x2, x - b.x0], [x2 - x, b.x1 - x], [y - y2, y - b.y0], [y2 - y, b.y1 - y]] as Point[]) {
    if (!p) { if (q < 0) return false; }
    else if (p < 0) from = Math.max(from, q / p);
    else to = Math.min(to, q / p);
  }
  return from <= to;
};
/** Every name that lies on an arrow, a helper line, the corner or another name, or leaves the grid. */
function clashes(plot: Plot, text: number) {
  const lines: [Point, Point][] = [...plot.legs, ...plot.arrows.map((a): [Point, Point] => [[0, 0], pointAt(a.angle, a.far)])];
  for (const a of plot.arcs) for (let i = 0; i < 12; i++) lines.push([pointAt(a.from + ((a.to - a.from) * i) / 12, a.radius), pointAt(a.from + ((a.to - a.from) * (i + 1)) / 12, a.radius)]);
  const boxes = plot.labels.map((l) => ({ id: l.id, ...boxOf(l, text) })), bad: string[] = [];
  // Half the width of an arrow head.
  const grown = (b: Box): Box => ({ x0: b.x0 - 0.15, x1: b.x1 + 0.15, y0: b.y0 - 0.15, y1: b.y1 + 0.15 });
  boxes.forEach((b, i) => {
    if (lines.some(([from, to]) => crosses(grown(b), from, to))) bad.push(`${b.id} lies on a line`);
    if (b.x0 < plot.view.x[0] || b.x1 > plot.view.x[1] || b.y0 < plot.view.y[0] || b.y1 > plot.view.y[1]) bad.push(`${b.id} leaves the grid`);
    for (const c of boxes.slice(i + 1)) if (b.x0 < c.x1 && c.x0 < b.x1 && b.y0 < c.y1 && c.y0 < b.y1) bad.push(`${b.id} lies on ${c.id}`);
  });
  return bad;
}

describe("the names on the grids", () => {
  // The text is 14 px on a phone. A low phone draws one unit as 16.2 px for `arrows`, 12.2 px for its last beat, and 19 px for `learn`.
  it("lie on nothing in `arrows`, at each beat", () => {
    for (let at = 1; at <= 8; at++) expect(clashes(arrowsPlot(at, START), 0.87), `beat ${at}`).toEqual([]);
  });
  it("lie on nothing in `arrows`, at each place of the turned arrow", () => {
    for (let turn = 0; turn <= 180; turn++) expect(clashes(arrowsPlot(9, turn), 1.15), `${turn} degrees`).toEqual([]);
  });
  it("lie on nothing in `learn`", () => {
    for (let at = 0; at <= 4; at++) expect(clashes(learnPlot(at), 0.68), `beat ${at}`).toEqual([]);
  });
  it("are found when they do lie on something", () => {
    const plot = arrowsPlot(1, START);
    expect(clashes({ ...plot, labels: [{ id: "x", x: 2, y: 1.5, side: "on", lines: ["on the arrow"] }] }, 1.15)).toEqual(["x lies on a line"]);
  });
});
