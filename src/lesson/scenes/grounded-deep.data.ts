import deep from "../../data/grounded-deep.json";
import data from "../../data/grounded.json";

// Only plain values: the build keeps them and leaves the files that they come from.
const { counts, each, questions, rules } = data;
export const N = questions.direct.length * each;
export const MODEL = data.model;
const withoutStart = (rule: string) => rule.replace("Use only the pages below. ", "");
export const RULE = { ours: withoutStart(rules.rule), strict: withoutStart(rules.strict) };

/** How often a question has no page, and what each error costs. All of it is made up. */
export const ASKED = 2000, NO_PAGE = ASKED / 10, WITH_PAGE = ASKED - NO_PAGE, PRICE = 5;
const errors = (rule: "missingRule" | "missingStrict", with_: "threeRule" | "threeStrict") => {
  const wrong = counts[rule].direct.wrong, refusedOf = counts[with_].direct.refused + counts[with_].step.refused;
  return { wrong, refusedOf, made: (wrong * NO_PAGE) / N, refused: (refusedOf * WITH_PAGE) / (2 * N) };
};
export const OURS = errors("missingRule", "threeRule"), STRICT = errors("missingStrict", "threeStrict");
const cost = (e: typeof OURS, price: number) => e.made * price + e.refused;
export const COST = { ours: cost(OURS, PRICE), strict: cost(STRICT, PRICE), oursEven: cost(OURS, 1), strictEven: cost(STRICT, 1) };
export const EVEN = (STRICT.refused - OURS.refused) / (OURS.made - STRICT.made);

const { place } = deep;
export const PAGES = deep.pages, MIDDLE = deep.middlePlace, TRIES = deep.seeds;
export const TOKENS = Math.round(place.tokens / 100) * 100, WINDOW = place.window;
export const HOUR = place.hour;
export const PLACED = { first: place.first, middle: place.middle, last: place.last, of: place.of };
export const BY_QUESTION = place.byQuestion;
export const MOVED = place.moved;
export const QUOTES = deep.quotes;
