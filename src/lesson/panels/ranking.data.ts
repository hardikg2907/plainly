import { round as chunk } from "@/content/follow/chunk";
import { round as embed } from "@/content/follow/embed";
import { round as grounded } from "@/content/follow/grounded";
import { round as hybrid } from "@/content/follow/hybrid";
import { round as measure } from "@/content/follow/measure";
import { round as model } from "@/content/follow/model";
import { round as rag } from "@/content/follow/rag";
import { round as scale } from "@/content/follow/scale";
import { LESSONS } from "@/content/lessons";
import { data, type Method, rank } from "@/lib/search";
import { panelsOf, panelsOfRound } from "../every-panel";

const panels = [...LESSONS.flatMap((l) => panelsOf(l.steps)), ...[model, rag, embed, chunk, hybrid, measure, grounded, scale].flatMap(panelsOfRound)];
const asked = panels.flatMap((p): [Method, number][] => (p.p === "results" ? p.methods.map((m) => [m, p.q]) : p.p === "places" ? p.qs.map((q) => [p.method, q]) : []));

/** The best results and the place of the right page, for each method and question that a list or a table shows. */
export const RANKING: Record<string, { question: string; page: string; place: number; top: { page: string; score: number }[] }> = Object.fromEntries(asked.map(([method, q]) => {
  const { question, page } = data.questions[q]!, hits = rank(method, q);
  const k = Math.max(3, ...panels.map((p) => (p.p === "results" && p.q === q ? (p.k ?? 3) : 0)));
  return [`${method} ${q}`, { question, page, place: hits.findIndex((h) => h.page === page) + 1, top: hits.slice(0, k).map((h) => ({ page: h.page, score: h.score })) }];
}));
