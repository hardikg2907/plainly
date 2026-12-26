import { LESSONS } from "@/content/lessons";
import type { Round } from "@/content/types";
import { data, type Method, rank } from "@/lib/search";
import { panelsOf, panelsOfRound } from "../every-panel";

const rounds = import.meta.glob<Round>(["../../content/follow/*.ts", "!**/*.test.ts"], { eager: true, import: "round" });
const panels = [...LESSONS.flatMap((l) => panelsOf(l.steps)), ...Object.values(rounds).flatMap(panelsOfRound)];
const asked = panels.flatMap((p): [Method, number][] => (p.p === "results" ? p.methods.map((m) => [m, p.q]) : p.p === "places" ? p.qs.map((q) => [p.method, q]) : []));

/** The best results and the place of the right page, for each method and question that a list or a table shows. */
export const RANKING: Record<string, { question: string; page: string; place: number; top: { page: string; score: number }[] }> = Object.fromEntries(asked.map(([method, q]) => {
  const { question, page } = data.questions[q]!, hits = rank(method, q);
  const k = Math.max(3, ...panels.map((p) => (p.p === "results" && p.q === q ? (p.k ?? 3) : 0)));
  return [`${method} ${q}`, { question, page, place: hits.findIndex((h) => h.page === page) + 1, top: hits.slice(0, k).map((h) => ({ page: h.page, score: h.score })) }];
}));
