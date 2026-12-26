import model from "@/data/model.json";
import { change } from "@/lib/measured";
import { data, mrr, placeOf, rank, recall, titleOf } from "@/lib/search";

export const MODEL = { question: model.question, page: model.page, runs: model.runs };
export const ASKED = data.questions.map((q) => ({ text: q.question, right: titleOf[q.page]! }));
export const PLACES = { meaning: data.questions.map((_, i) => placeOf("meaning", i)), position: data.questions.map((_, i) => placeOf("position", i)) };
export const MRR = { meaning: mrr("meaning"), position: mrr("position") };
export const RECALL = { meaning: { plain: recall("meaning", "plain"), code: recall("meaning", "code") }, position: { plain: recall("position", "plain"), code: recall("position", "code") } };
export const MOVED = change("meaning", "position");
export const KINDS = data.questions.map((q) => q.kind);
/** The three pages that the old search sends for the first question, and whether each is the right one. */
export const TOP3 = rank("meaning", 0).slice(0, 3).map((h) => ({ title: titleOf[h.page]!, right: h.page === data.questions[0]!.page }));
const mean = (method: "meaning" | "position", kind: "plain" | "code") => {
  const points = data.questions.flatMap((q, i) => (q.kind === kind ? [placeOf(method, i) ? 1 / placeOf(method, i) : 0] : []));
  return points.reduce((a, b) => a + b, 0) / points.length;
};
export const GROUP_MRR = { code: { meaning: mean("meaning", "code"), position: mean("position", "code") }, plain: { meaning: mean("meaning", "plain"), position: mean("position", "plain") } };
/** The page that the question about the earbuds sent to the model. */
export const PAGE = data.pages.find((p) => p.id === data.questions[4]!.page)!;
