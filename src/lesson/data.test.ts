import { stripTypeScriptTypes } from "node:module";
import { describe, expect, it } from "vitest";
import { CHECKS } from "@/content/all-checks";
import { LESSONS } from "@/content/lessons";
import { ROUNDS } from "@/follow/rounds";
import { data, type Method, rank, titleOf } from "@/lib/search";
import { bakeSource } from "../../scripts/bake";
import { panelsOf, panelsOfRound } from "./every-panel";
import { loadCases } from "./load";
import { RANKING } from "./panels/ranking.data";
import { PAGES } from "./space/space.data";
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
    const rounds = await Promise.all(Object.values(ROUNDS).map((load) => load()));
    const panels = [...LESSONS.flatMap((l) => panelsOf(l.steps)), ...rounds.flatMap((r) => panelsOfRound(r))];
    const wanted = panels.flatMap((p) => (p.p === "results" ? p.methods.map((m) => [m, p.q, p.k ?? 3] as const) : p.p === "places" ? p.qs.map((q) => [p.method, q, 3] as const) : []));
    expect(wanted.length).toBeGreaterThan(0);
    for (const [method, q, k] of wanted) {
      const row = RANKING[`${method} ${q}`]!, { question, page } = data.questions[q]!;
      expect(row, `${method} ${q}`).toMatchObject({ question, page, place: rank(method, q).findIndex((h) => h.page === page) + 1 });
      expect(row.top.slice(0, k)).toEqual(hits(method, q, k));
    }
  });

  it("holds the title of every page, and every page that has a place", () => {
    expect(PAGES.map((p) => p.id)).toEqual(data.pages.filter((p) => data.map.pages[p.id]).map((p) => p.id));
    expect(titles).toEqual(titleOf);
  });
});

it("gives each lesson its first three cases", async () => {
  for (const l of LESSONS) expect(await loadCases(l.id), l.id).toEqual(CHECKS[l.question]!.slice(0, 3));
});
