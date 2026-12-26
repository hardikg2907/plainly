import { describe, expect, it } from "vitest";
import vectors from "../../../public/data/vectors.json";
import { data, placeOf, rank, titleOf } from "@/lib/search";
import { SIDE, placeIn } from "./drawn";
import { nearest } from "./space";
import { MODELS, PAIRS } from "./drawings";
import { clashes, fanLayout, type Layout, lineBoxes, mapLayout, owns, Q, type Room, TALL, widthOf } from "./layout";
import { PAGES, QUESTIONS } from "./space.data";
import { firstAndRight, headRoom, LAMP, LAMPS, namedIn, PARCEL, THOUGHTS } from "./thoughts";

const plain = QUESTIONS.flatMap((q, i) => (q ? [{ q, i }] : []));
/** What the reader can choose, and then the two questions as the lesson tells them. */
const SHOWN = [...plain.map(({ i }) => ({ i, names: firstAndRight(i), scores: true })), ...[PARCEL, LAMP].map((i) => ({ i, ...namedIn(i) }))];
/** The picture side of a wide window and of a phone, in units of 1/16 rem. */
const SIZES: [number, number][] = [[620, 560], [680, 640], [760, 600], [840, 700], [992, 860], [992, 1100], [1120, 780], [320, 304], [320, 330], [343, 340], [343, 420], [375, 304], [375, 330], [375, 400], [398, 470], [430, 520], [540, 420]];
const room = ([width, height]: [number, number], fan: boolean): Room => ({ width, height, top: headRoom(width, fan) });
const inPicture = (l: Layout, { width, height }: Room) => [...l.dots, l.q!].every((d) => d.x >= 5 && d.y >= 5 && d.x <= width - 5 && d.y <= height - 5);

/** The page names that stand clearly nearer to another point than to their own. The question has its own colour. */
const astray = (l: Layout) => [...l.names.values()].filter((n) => n.id !== Q && !owns(n.box, l.dots[PAGES.findIndex((p) => p.id === n.id)]!, [...l.dots, l.q ?? []].flat(), -6)).map((n) => n.text);

describe("the measured picture", () => {
  it("draws every page at its real distance from the question", () => {
    for (const size of SIZES) for (const { i, names, scores } of SHOWN) {
      const q = QUESTIONS[i]!, l = fanLayout(room(size, true), i, names, scores);
      l.dots.forEach((d, n) => expect(Math.hypot(d.x - l.q!.x, d.y - l.q!.y) / l.scale, `${size} ${q.text} ${PAGES[n]!.id}`).toBeCloseTo(1 - q.scores[n]!, 6));
    }
  });
  it("keeps every name off the points, the lines and the other names, for every question and size", () => {
    for (const size of SIZES) for (const { i, names, scores } of SHOWN) {
      const q = QUESTIONS[i]!, r = room(size, true), l = fanLayout(r, i, names, scores);
      expect(clashes(l, names), `${size} ${q.text}`).toEqual([]);
      expect([...l.names.keys()].sort(), `${size} ${q.text}`).toEqual([Q, ...names].sort());
      expect(inPicture(l, r), `${size} ${q.text}`).toBe(true);
      if (size[0] >= 375 && size[1] >= 330) expect(astray(l), `${size} ${q.text}`).toEqual([]);
    }
  });
});

it("has room for the names under the list of questions on a phone too", () => {
  for (const [width, height] of [[320, 200], [320, 240], [343, 220], [375, 210], [375, 250], [430, 330]] as const) for (const { i } of plain) {
    const names = firstAndRight(i), l = fanLayout({ width, height, top: 12 }, i, names, true);
    expect(clashes(l, names), `${width} x ${height} ${QUESTIONS[i]!.text}`).toEqual([]);
    expect(l.names.size).toBe(names.length + 1);
  }
});

describe("the map", () => {
  it("keeps the few names of each thought free", () => {
    for (const size of SIZES) for (const t of THOUGHTS) if (t.mode === "map") {
      const r = { width: size[0], height: size[1], top: t.q === undefined && !t.head ? 24 : headRoom(size[0], false) }, l = mapLayout(r, t.names ?? [], t.q);
      expect(clashes(l), `${size} ${t.names}`).toEqual([]);
      if (size[0] >= 375 && size[1] >= 330) expect(astray(l), `${size} ${t.names}`).toEqual([]);
      expect(l.names.size, `${size} ${t.names} ${t.q}`).toBe((t.names?.length ?? 0) + (t.q === undefined ? 0 : 1));
    }
  });
  it("has room for the names when the reader picks a page, and the right page is the closest point", () => {
    const app = plain.find(({ q }) => q.text.startsWith("The app"))!;
    for (const size of SIZES) {
      const r = { width: size[0], height: size[1], top: 24 }, l = mapLayout(r, PAGES.map((p) => p.id), app.i, [app.q.right], size[0] < 560 ? 12.5 : 15);
      expect(clashes(l, [app.q.right]), String(size)).toEqual([]);
      // A phone may leave two names out. The list under the picture still has them.
      expect(l.names.size, String(size)).toBeGreaterThanOrEqual(PAGES.length - (size[0] < TALL ? 1 : -1));
      expect(l.names.has(app.q.right), String(size)).toBe(true);
      expect(astray(l), String(size)).toEqual([]);
      const way = l.dots.map((d) => Math.hypot(d.x - l.q!.x, d.y - l.q!.y));
      expect(PAGES[way.indexOf(Math.min(...way))]!.id, String(size)).toBe(app.q.right);
    }
  });
  it("moves closer on a phone after the answer, so that the right page has its name", () => {
    for (const { q, i } of plain) for (const [width, height] of [[343, 240], [375, 260], [430, 300]] as const) {
      const l = mapLayout({ width, height, top: 24 }, [q.right], i, [q.right], 15, nearest(i));
      expect(clashes(l, [q.right]), `${width} ${q.text}`).toEqual([]);
      expect(l.names.has(q.right), `${width} ${q.text}`).toBe(true);
    }
  });
  it("shows the lamp pages as neighbours", () => {
    for (const size of SIZES) {
      const { dots } = mapLayout({ width: size[0], height: size[1], top: 24 }, []), at = (id: string) => dots[PAGES.findIndex((p) => p.id === id)]!;
      const from = at(LAMPS[1]!), near = [...PAGES].filter((p) => p.id !== LAMPS[1]).sort((a, b) => Math.hypot(at(a.id).x - from.x, at(a.id).y - from.y) - Math.hypot(at(b.id).x - from.x, at(b.id).y - from.y));
      expect(LAMPS, String(size)).toContain(near[0]!.id);
    }
  });
});

it("holds the real scores and places", () => {
  for (const { q, i } of plain) {
    const best = rank("meaning", i, "page");
    expect(q).toMatchObject({ text: data.questions[i]!.question, right: data.questions[i]!.page, firstId: best[0]!.page, first: titleOf[best[0]!.page], place: placeOf("meaning", i, "page") });
    for (const h of best) { const n = PAGES.findIndex((p) => p.id === h.page); if (n >= 0) expect(q.scores[n]).toBeCloseTo(h.score, 3); }
  }
});

it("shows the same results as the search that the reader builds", () => {
  const dot = (a: number[], b: number[]) => a.reduce((sum, x, i) => sum + x * b[i]!, 0), cosine = (a: number[], b: number[]) => dot(a, b) / Math.sqrt(dot(a, a) * dot(b, b));
  for (const { q } of plain) {
    const asked = (vectors.questions as Record<string, number[]>)[q.text];
    if (!asked) continue;
    const built = Object.entries(vectors.pages as Record<string, number[]>).map(([title, v]) => ({ title, score: cosine(asked, v) })).sort((a, b) => b.score - a.score).slice(0, 5);
    expect(q.five.map((id) => titleOf[id]), q.text).toEqual(built.map((b) => b.title));
  }
});

describe("the drawings with places that we made up", () => {
  const box = (d: (typeof PAIRS)[number]["dots"][number], size: { width: number; height: number }) => {
    const p = placeIn(size, d.x, d.y), [dx, dy, anchor] = SIDE[d.side], text = size.width < TALL ? 15 : 17, lines = d.name.split("\n"), w = Math.max(...lines.map((t) => widthOf(t, text))), h = text * 0.6 * lines.length, x = p.x + dx, left = anchor === "start" ? x : anchor === "end" ? x - w : x - w / 2;
    // A name above its point grows upwards.
    const up = d.side === "above" ? h - text * 0.6 : 0;
    return { id: d.id, p, name: [left, p.y + dy - h - up, left + w, p.y + dy + h - up] as const };
  };
  const over = (a: readonly number[], b: readonly number[]) => a[0]! < b[2]! && b[0]! < a[2]! && a[1]! < b[3]! && b[1]! < a[3]!;
  it("keep their names apart, in the picture and off the points and lines", () => {
    // Under 19 rem the picture never gets.
    for (const [width, height] of SIZES) for (const [k, drawing] of [...PAIRS, ...MODELS].entries()) {
      const all = drawing.dots.map((d) => box(d, { width, height })), found: string[] = [];
      for (const a of all) {
        if (a.name[0] < 4 || a.name[2] > width - 4 || a.name[3] > height - 28) found.push(`${a.id} leaves`);
        for (const b of all) if (a !== b && (over(a.name, [b.p.x - 7, b.p.y - 7, b.p.x + 7, b.p.y + 7]) || over(a.name, b.name))) found.push(`${a.id} on ${b.id}`);
        for (const l of drawing.lines) { const at = (id: string) => all.find((x) => x.id === id)!.p; if (lineBoxes(at(l.from), at(l.to)).some((b) => over(a.name, b))) found.push(`${a.id} on a line`); }
      }
      expect(found, `drawing ${k} at ${width} x ${height}`).toEqual([]);
    }
  });
  it("show the closest page that the words name", () => {
    for (const size of SIZES) for (const { dots, lines } of MODELS) {
      const at = (id: string) => { const d = dots.find((x) => x.id === id)!; return placeIn({ width: size[0], height: size[1] }, d.x, d.y); }, q = at("q");
      const far = dots.filter((d) => d.id !== "q" && !d.ghost).map((d) => ({ id: d.id, l: Math.hypot(at(d.id).x - q.x, at(d.id).y - q.y) })).sort((a, b) => a.l - b.l);
      expect(far[0]!.id, String(size)).toBe(lines[0]!.to);
      expect(far[1]!.l / far[0]!.l, String(size)).toBeGreaterThan(1.3);
    }
  });
});
