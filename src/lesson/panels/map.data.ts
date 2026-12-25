import { data, rank } from "@/lib/search";

/** The help pages that the map draws. */
export const PAGES = data.pages.filter((p) => data.map.pages[p.id]).map((p) => ({ id: p.id, at: data.map.pages[p.id]! }));
export const QUESTIONS = data.questions.map((q, i) => ({
  question: q.question, kind: q.kind, page: q.page, at: data.map.questions[String(q.id)]!,
  top: rank("meaning", i).slice(0, 3).map(({ page, score }) => ({ page, score })),
}));
