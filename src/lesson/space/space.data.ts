import { data, placeOf, rank, titleOf } from "@/lib/search";

const { chunks, sims } = data.sets.page;
// Here each page has one vector, as in the code of the lesson. Chunks come later in the course.
export const ALL_PAGES = data.pages.length;
/** The help pages that can stand in the picture. The lists of error codes would only fill it. */
export const PAGES = data.pages.filter((p) => data.map.pages[p.id]).map((p) => ({ id: p.id, name: titleOf[p.id]!.replace(/,.*$/, ""), at: data.map.pages[p.id]! }));
/** `scores` has the place of PAGES. `first` is the closest page of all, and `place` is where the right page stands. */
export const QUESTIONS = data.questions.map((q, i) => (q.kind !== "plain" ? null : {
  text: q.question, right: q.page, at: data.map.questions[String(q.id)]!, first: titleOf[rank("meaning", i, "page")[0]!.page]!, firstId: rank("meaning", i, "page")[0]!.page, place: placeOf("meaning", i, "page"), five: rank("meaning", i, "page").slice(0, 5).map((h) => h.page),
  scores: PAGES.map((p) => Number(Math.max(...chunks.flatMap((c, n) => (c.page === p.id ? [sims[i]![n]!] : []))).toFixed(4))),
}));
