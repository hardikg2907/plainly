/** What the lesson on evals in CI and its pictures read from the recorded replies, and the sums on them. */
import data from "../../data/release.json";

export const { cases: CASES, yesNo: YES_NO, runs: RUNS, replies: REPLIES, prompts: PROMPTS, unread: UNREAD, shown: SHOWN, chair: CHAIR, better: BETTER, money: MONEY, needed: NEEDED, must: MUST, typical: TYPICAL, limit: LIMIT, gradedNew: GRADED, agreed: AGREED } = data;

/** The chair case in its ten runs: true is right, false is wrong, null gives no clear answer. In the order of the runs. */
const chairRuns = (marks: string) => [...marks].map((m) => (m === "r" ? true : m === "w" ? false : null));
export const CHAIR_RUNS = { old: chairRuns(data.chairRuns.old), new: chairRuns(data.chairRuns.new) };
export const CHAIR_PAGE = data.chairPage;
export const PAUSED_PAGE = data.pausedPage;
/** Replies of the changed prompt that call the chair inside the window, and how many of them ask for card details. */
export const WITHIN = data.within;
/** Two runs of the old prompt that differ in as many cases as two runs do on average. */
export const FLIP_RUNS = data.flipRuns;

/** The script writes the third answer as one word. */
const said = (x: typeof data.firstRuns.code) => ({ ...x, answer: x.answer === "cant" ? "can’t tell" : x.answer });
/** The gate on runs 1 to 3 of each prompt, and on one typical run with one and two tries of the new one. */
export const FIRST = { code: said(data.firstRuns.code), read: said(data.firstRuns.read) };
export const TRIES = { code: { one: said(data.tries.code.one), two: said(data.tries.code.two) }, read: { one: said(data.tries.read.one), two: said(data.tries.read.two) } };

/** Right cases of 70, as the mean of the ten runs. The second reading keeps one place, so that its fall is the gap between its two scores. */
export const SCORE = {
  code: { old: Math.round(data.score.code.old), new: Math.round(data.score.code.new) },
  read: data.score.read,
};
export const FELL = Math.round(10 * (data.score.read.old - data.score.read.new)) / 10;
export const FELL_RANGE = { low: Math.round(data.fallRange.read[0]!), high: Math.round(data.fallRange.read[1]!) };
/** Cases of 100 that switch between two tests of the old prompt with 1, 3 and 5 runs, and how many of our 70 do so with 1. */
export const FLIPS = data.flips.old.map((f) => Math.round(100 * f));
export const FLIPPED = Math.round(data.flips.old[0]! * data.cases);
/** How often "no failed run of 3" is red for the chair with the old prompt, of 100 releases. */
export const CHAIR_RED = Math.round(100 * data.chairRed);
/** How often each answer of the gate comes, of 100 choices of 3 runs a side, with the reading. `SELF` is the old prompt against itself. */
export const GATE = { stop: Math.round(100 * data.gate.read.stop), ship: Math.round(100 * data.gate.read.ship), cant: Math.round(100 * data.gate.read.cant) };
export const SELF = { stop: Math.round(100 * data.gate.same.stop), cant: Math.round(100 * data.gate.same.cant) };
/** What one more try added to the new prompt, on average over all choices of runs. */
export const ADDED = Math.round(data.retry.read.new[1]! - data.retry.read.new[0]!);

/** Simulated answers of 100 tries. Each sentence that shows one names its cases and its limit. */
export const SIM = Object.fromEntries(Object.entries(data.sim).map(([k, v]) => [k, Math.round(100 * v)])) as Record<keyof typeof data.sim, number>;
/** Cases of 100 that change by luck in the simulations. */
export const LUCK = Math.round(100 * data.luck);

/** The balance of the changed cases, and the three answers. The limit is in cases, and ship is asked first. */
function gate(worse: number, better: number, limit: number) {
  const net = worse - better, spread = Math.sqrt(worse + better);
  return { worse, better, net, changed: worse + better, spread, top: net + 2 * spread, answer: net + 2 * spread <= limit ? "ship" : net > 2 * spread ? "stop" : "can’t tell" };
}
/** Say numbers: the same fall from 90 to 86 of 100, with other changes under it, and the cases that questions use. */
export const SIZE = 100, SAY_LIMIT = 10;
export const BEFORE = 90, AFTER = 86;
export const MANY = gate(12, 8, SAY_LIMIT);
/** A fall that is clear, and still under the limit with bad luck. */
export const CLEAR = gate(5, 0, SAY_LIMIT);
export const FEW = gate(4, 0, SAY_LIMIT);
export const ASKED = gate(10, 6, SAY_LIMIT);
export const BIG = gate(24, 16, SAY_LIMIT);
/** Too close to call, so that only the reading can find the harm among the better cases. */
export const HARMED = gate(14, 11, SAY_LIMIT);
export const NIGHT = { cases: 200, limit: 20, ...gate(9, 1, 20) };
/** 2 spreads of the cases that change by luck among 100. */
export const LUCK_SPREADS = 2 * Math.sqrt(100 * data.luck);
/** How often a case that is right in 3 of its 10 runs passes with one try and with two, in two different runs. */
export const LUCKY_CASE = { right: 3, one: 3 / 10, two: 1 - (7 * 6) / (10 * 9) };
