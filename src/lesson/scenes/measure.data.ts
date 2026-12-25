import model from "@/data/model.json";
import { change } from "@/lib/measured";
import { data, mrr, placeOf, recall, titleOf } from "@/lib/search";

export const MODEL = { question: model.question, page: model.page, runs: model.runs };
export const ASKED = data.questions.map((q) => ({ text: q.question, right: titleOf[q.page]! }));
export const PLACES = { meaning: data.questions.map((_, i) => placeOf("meaning", i)), position: data.questions.map((_, i) => placeOf("position", i)) };
export const MRR = { meaning: mrr("meaning"), position: mrr("position") };
export const RECALL = { meaning: { plain: recall("meaning", "plain"), code: recall("meaning", "code") }, position: { plain: recall("position", "plain"), code: recall("position", "code") } };
export const MOVED = change("meaning", "position");
export const KINDS = data.questions.map((q) => q.kind);
