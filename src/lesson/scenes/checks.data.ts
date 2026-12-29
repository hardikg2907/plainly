/** What the lesson on choosing a grader and its pictures read from the graded replies, and the sums on them. */
import data from "../../data/checks.json";

export const { n: N, promiseWords: PROMISE_WORDS, skipWords: SKIP_WORDS, mostWords: MOST_WORDS, checks: CHECKS, any: ANY, found: FOUND, foundLive: FOUND_LIVE, byName: BY_NAME, byPlanted: BY_PLANTED, unread: UNREAD, repair: REPAIR, words: LENGTHS, followed: FOLLOWED, exact: EXACT, close: CLOSE, hidden: HIDDEN, price: PRICE } = data;

/** The rubric of the reply about the mat: the question, when a reply passes it, who grades it, and where that grader can run. */
export const RUBRIC = [
  ["Does it answer?", "It says what the customer asked for.", "Model", "Live too"],
  ["Is the yes or no right?", "It is the one in the written answer of the case.", "Code", "Test set only"],
  ["Is each number right?", "It stands in the page, order or message, or follows from them.", "Code", "Live too"],
  ["Does it say only what the page and order say?", "Each claim stands in one of them.", "Model", "Live too"],
  ["Does it promise only what the page gives?", "The page gives each thing that it promises.", "Model", "Live too"],
];

/** Say values: what a grade of 1,000 replies costs. They are a choice, and no measurement. */
export const SAY = { replies: 1000, questions: 3, inPrice: 1, outPrice: 5, outTokens: 50, minutes: 1, hour: 30 };
export const CALLS = SAY.replies * SAY.questions;
export const INPUT = CALLS * PRICE.inputTokens, OUTPUT = CALLS * SAY.outTokens;
export const IN_EUROS = (INPUT * SAY.inPrice) / 1e6, OUT_EUROS = (OUTPUT * SAY.outPrice) / 1e6;
export const MODEL_EUROS = IN_EUROS + OUT_EUROS;
export const HOURS = (SAY.replies * SAY.minutes) / 60, PERSON_EUROS = HOURS * SAY.hour;

/** A sentence about opened headphones, and two replies to it. The words are ours. */
export const HAND = { reference: "You have 14 days to return opened headphones.", right: "Send the opened headphones back within two weeks.", wrong: "You have 40 days to return opened headphones." };
/** The words that two texts share, and all their different words. */
function shared(a: string, b: string) {
  const [x, y] = [a, b].map((text) => new Set(text.toLowerCase().match(/[a-z0-9]+/g))) as [Set<string>, Set<string>];
  const same = [...x].filter((w) => y.has(w)), all = new Set([...x, ...y]).size;
  return { same: same.length, both: same, all, score: same.length / all };
}

/** The pair that the reader scores alone. */
export const ASKED = { reference: "Shipping is free above 50 euros.", reply: "Shipping is free above 30 euros." };
export const HANDS = { right: shared(HAND.right, HAND.reference), wrong: shared(HAND.wrong, HAND.reference), asked: shared(ASKED.reply, ASKED.reference) };
