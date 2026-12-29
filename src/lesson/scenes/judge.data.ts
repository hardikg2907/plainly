/** What the lesson on the LLM judge and its pictures read from the stored verdicts, and the sums on them. */
import data from "../../data/judge.json";

export const { limits: LIMITS, good: GOOD, bad: BAD, planted: PLANTED, promises: PROMISES, judges: JUDGES, halves: HALVES, repair: REPAIR, other: OTHER, own: OWN, prompts: PROMPTS, followed: FOLLOWED } = data;
/** The bad replies of each failure mode, with how many code stopped at the fault and how many each judge fails. */
export const MODES = data.byName;
export const FEWEST = Math.min(...MODES.map((m) => m.n)), MOST_BAD = Math.max(...MODES.map((m) => m.n));
/** The two failure modes that no code check found. */
export const [WRONG_RULE, NOT_ON_PAGE] = ["wrong rule", "not on the page"].map((name) => MODES.find((m) => m.name === name)!);
export const { tries: TRIES, promisesReason: PROMISES_REASON, wordings: WORDINGS, more: MORE_SHARES, fewLabels: FEW_LABELS, yesFrom: YES_FROM } = data;

/** "Our small model" and "a second small model" in the text. */
export const OURS = JUDGES.qwen, SECOND = JUDGES.llama;
export const GRADED = GOOD + BAD;

/** Say numbers: a judge on 100 labelled replies, for the calculation by hand. */
export const HAND = { passedGood: 72, stoppedGood: 8, passedBad: 4, caughtBad: 16 };
const goodOnes = HAND.passedGood + HAND.stoppedGood, badOnes = HAND.passedBad + HAND.caughtBad;
/** The share of passes among all replies, from the share that a judge reports and its two rates. */
const corrected = (reported: number, tpr: number, tnr: number) => (reported + tnr - 1) / (tpr + tnr - 1);

const tpr = HAND.passedGood / goodOnes, tnr = HAND.caughtBad / badOnes, reported = (HAND.passedGood + HAND.passedBad) / (goodOnes + badOnes);
export const BY_HAND = { good: goodOnes, bad: badOnes, all: goodOnes + badOnes, tpr, tnr, reported, corrected: corrected(reported, tpr, tnr) };
/** Replies of another set: the true share of good ones, and for each judge what it reports and what the correction gives with its rates. */
export const OTHERS = { replies: OTHER.replies, true: OTHER.good / OTHER.replies, ours: OTHER.judges.qwen.ref, second: OTHER.judges.llama.ref };
