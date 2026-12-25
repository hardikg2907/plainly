import scale from "../data/scale.json";
import rerank from "../data/rerank.json";
import { data, type Kind, type Method, placeOf } from "./search";

/** The results of scripts/measure_index.py and scripts/measure_reranker.py. */
export { scale };
export const effortOf = (effort: number) => scale.large.index.find((r) => r.effort === effort)!;
export const afterOf = (take: number) => scale.filter.after.find((r) => r.take === take)!;

export type Reranker = "minilm" | "mxbai";
export const reranker = (id: Reranker) => ({ ...rerank[id], read: rerank.read });
type List = Method | Reranker;
const inTop = (list: List, q: number) => { const p = list === "minilm" || list === "mxbai" ? rerank[list].places[q]! : placeOf(list, q); return p > 0 && p <= 3; };

/** What a change did to one kind of question: how many right pages are in the first three now, and how many questions moved in or out. */
export function change(from: List, to: List, kind?: Kind) {
  const rows = data.questions.map((q, i) => ({ q, i })).filter(({ q }) => !kind || q.kind === kind).map(({ i }) => [inTop(from, i), inTop(to, i)] as const);
  return { before: rows.filter(([a]) => a).length, after: rows.filter(([, b]) => b).length, n: rows.length, better: rows.filter(([a, b]) => !a && b).length, worse: rows.filter(([a, b]) => a && !b).length };
}
/** When `n` coins are thrown, all of them show the same side in 1 of this many tries. */
export const coins = (n: number) => 2 ** (n - 1);
