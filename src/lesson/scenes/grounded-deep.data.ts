import deep from "../../data/grounded-deep.json";
import data from "../../data/grounded.json";

import { BASE } from "./rag-base";

// Only plain values: the build keeps them and leaves the files that they come from.
const { counts, each, questions, rules } = data;
export const N = questions.direct.length * each;
export const MODEL = data.model;
export const RULE = { ours: rules.rule, strict: rules.strict };

/**
 * The request behind the answer `samples.keyboard`, as `scripts/record_grounded.mjs` sent it: the strict instruction, three whole pages, seed 1.
 * The text of each page is left out after its title.
 */
const PAGE_TITLES = ["Refund policy", "Cancel an order", "Lost deliveries"];
const keyboard = questions.direct.find((q) => q.id === "keyboard")!;
export const REQUEST = {
  model: data.model,
  system: [`${BASE} ${rules.strict}`, ...PAGE_TITLES.map((title) => `# ${title} …`)].join("\n\n"),
  user: keyboard.ask,
  pages: PAGE_TITLES,
  reply: data.samples.keyboard,
};

/** Two rules on the same questions, and what each error costs. All of it is made up. */
export const ASKED = 2000, NO_PAGE = ASKED / 10, WITH_PAGE = ASKED - NO_PAGE, PRICE = 5;
const rule = (made: number, misread: number, refused: number) => ({ made, misread, wrong: made + misread, refused });
export const OURS = rule(80, 220, 40), STRICT = rule(60, 180, 280);
const cost = (r: typeof OURS, price: number) => r.wrong * price + r.refused;
export const COST = { ours: cost(OURS, PRICE), strict: cost(STRICT, PRICE), oursEven: cost(OURS, 1), strictEven: cost(STRICT, 1) };
/** The strict rule is cheaper when a wrong answer costs more than this many wrong refusals. */
export const EVEN = (STRICT.refused - OURS.refused) / (OURS.wrong - STRICT.wrong);

/** What our model did with the two rules: made up without the page, and wrong or refused with it. */
const measured = (without: "missingRule" | "missingStrict", with_: "threeRule" | "threeStrict") => ({
  made: counts[without].direct.wrong, misread: counts[with_].direct.wrong + counts[with_].step.wrong, refused: counts[with_].direct.refused + counts[with_].step.refused,
});
export const REAL = { ours: measured("missingRule", "threeRule"), strict: measured("missingStrict", "threeStrict") };

const { place } = deep;
export const PAGES = deep.pages, MIDDLE = deep.middlePlace, TRIES = deep.seeds;
export const TOKENS = Math.round(place.tokens / 100) * 100, WINDOW = place.window;
export const CARD = place.example;
/** The same request for a quote, without and with words for "I don't know". */
export const FORMAT = { rule: counts.missingRule.direct.wrong, quote: counts.missingQuote.direct.wrong, fair: deep.format.without.wrong };
export const PLACED = { first: place.first, middle: place.middle, last: place.last, of: place.of };
export const BY_QUESTION = place.byQuestion;
export const MOVED = place.moved;
export const QUOTES = deep.quotes;
