import { stripTypeScriptTypes } from "node:module";
import { describe, expect, it } from "vitest";
import { CHECKS } from "@/content/checks";
import { LESSONS } from "@/content/lessons";
import { ROUNDS } from "@/follow/rounds";
import { data, type Method, rank, recall, titleOf } from "@/lib/search";
import { bakeSource } from "../../scripts/bake";
import { panelsOf, panelsOfRound } from "./every-panel";
import { PAGES, QUESTIONS } from "./panels/map.data";
import { RANKING } from "./panels/ranking.data";
import { RECALL } from "./panels/recall.data";
import { titleOf as titles } from "./titles.data";

const files = import.meta.glob<Record<string, unknown>>(["./**/*.data.ts", "../build/*.data.ts", "../search/*.data.ts"], { eager: true });
const sources = import.meta.glob<string>(["./**/*.data.ts", "../build/*.data.ts", "../search/*.data.ts"], { eager: true, query: "?raw", import: "default" });
const hits = (method: Method, q: number, k: number) => rank(method, q).slice(0, k).map(({ page, score }) => ({ page, score }));

describe("the tables that the build bakes", () => {
  it.each(Object.keys(files))("%s becomes plain data with the same values", async (path) => {
    const code = bakeSource(sources[path]!, files[path]!)!;
    expect(code).not.toMatch(/^import/m);
    const baked = await import(/* @vite-ignore */ `data:text/javascript,${encodeURIComponent(stripTypeScriptTypes(code))}`);
    expect({ ...baked }).toEqual({ ...files[path] });
  });

  it("holds every list and every place that a panel can ask for", async () => {
    const rounds = await Promise.all(Object.values(ROUNDS).map((r) => r.load()));
    const panels = [...LESSONS.flatMap((l) => panelsOf(l.steps)), ...rounds.flatMap((r) => panelsOfRound(r.round))];
    const wanted = panels.flatMap((p) => (p.p === "results" ? p.methods.map((m) => [m, p.q, p.k ?? 3] as const) : p.p === "places" ? p.qs.map((q) => [p.method, q, 3] as const) : []));
    expect(wanted.length).toBeGreaterThan(0);
    for (const [method, q, k] of wanted) {
      const row = RANKING[`${method} ${q}`]!, { question, page } = data.questions[q]!;
      expect(row, `${method} ${q}`).toMatchObject({ question, page, place: rank(method, q).findIndex((h) => h.page === page) + 1 });
      expect(row.top.slice(0, k)).toEqual(hits(method, q, k));
    }
  });

  it("holds the count of every method and kind", () => {
    for (const method of ["meaning", "keyword", "sum", "position", "router"] as const)
      expect(RECALL[method]).toEqual({ plain: recall(method, "plain"), code: recall(method, "code"), all: recall(method) });
  });

  it("holds the map for every question that the reader can choose", () => {
    expect(PAGES.map((p) => p.id)).toEqual(data.pages.filter((p) => data.map.pages[p.id]).map((p) => p.id));
    expect(QUESTIONS).toHaveLength(data.questions.length);
    data.questions.forEach((q, i) => expect(QUESTIONS[i]).toEqual({ question: q.question, kind: q.kind, page: q.page, at: data.map.questions[String(q.id)], top: hits("meaning", i, 3) }));
    expect(titles).toEqual(titleOf);
  });
});

it("holds the first three cases of each lesson", async () => {
  for (const l of LESSONS) expect((files[`./cases/${l.id}.data.ts`] as { CASES: unknown }).CASES, l.id).toEqual(CHECKS[l.question]!.slice(0, 3));
});
