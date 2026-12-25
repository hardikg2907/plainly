import model from "@/data/model.json";
import { data, tokensPerPage as perPage } from "@/lib/search";

export const MODEL = { model: model.model, runs: model.runs, none: model.none, page: model.page, wrong: model.wrong, wrongRule: model.wrongRule, tokens: model.tokens, question: model.question, rule: model.rule };
export const PAGE_COUNT = data.pages.length;
export const tokensPerPage = perPage;
