import model from "@/data/model.json";
import counted from "@/data/rag-tokens.json";
import { data } from "@/lib/search";

export const MODEL = { model: model.model, runs: model.runs, none: model.none, page: model.page, wrong: model.wrong, wrongRule: model.wrongRule, tokens: model.tokens, question: model.question, rule: model.rule, answer: model.samples.page };
export const PAGE_COUNT = data.pages.length;
/** Rounded to tens, as the text says it. */
export const tokensPerPage = Math.round(counted.all.tokens / counted.all.pages / 10) * 10;
/** The sentences of the page that stands for a wrong find. */
export const GUARANTEE = data.pages.find((p) => p.title === "Two-year guarantee")!.body.split("\n").filter((l) => l && !l.startsWith("#"));
