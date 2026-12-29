/** What the lesson on evals in CI and its pictures read from the recorded replies, and the sums on them. */
import data from "../../data/release.json";

export const { cases: CASES, yesNo: YES_NO, runs: RUNS, replies: REPLIES, prompts: PROMPTS, unread: UNREAD, shown: SHOWN, chair: CHAIR, better: BETTER, money: MONEY, needed: NEEDED, must: MUST, calls: CALLS, typical: TYPICAL } = data;

/** Right cases of 70, as the mean of the ten runs. */
export const SCORE = {
  code: { old: Math.round(data.score.code.old), new: Math.round(data.score.code.new) },
  read: { old: Math.round(data.score.read.old), new: Math.round(data.score.read.new) },
};
export const FELL = Math.round(data.score.read.old - data.score.read.new);
/** Cases of 100 that change between two tests of the old prompt with 1, 3 and 5 runs, and how many of our 70 do so with 1. */
export const FLIPS = data.flips.old.map((f) => Math.round(100 * f));
export const FLIPPED = Math.round(data.flips.old[0]! * data.cases);
/** How often each answer of the gate comes, of 100 choices of 3 runs a side, with the reading. */
export const GATE = { stop: Math.round(100 * data.gate.read.stop), ship: Math.round(100 * data.gate.read.ship), cant: Math.round(100 * data.gate.read.cant) };
/** What one more try added to the new prompt, on average over all choices of runs. */
export const ADDED = Math.round(data.retry.read.new[1]! - data.retry.read.new[0]!);

/** The balance of the changed cases, and the three answers. The limit is in cases. */
function gate(worse: number, better: number, mayLose: number) {
  const net = worse - better, spread = Math.sqrt(worse + better);
  return { worse, better, net, changed: worse + better, spread, top: net + 2 * spread, answer: net > 2 * spread ? "stop" : net + 2 * spread <= mayLose ? "ship" : "can’t tell" };
}
/** Say numbers: the same fall from 90 to 86 of 100, with other changes under it, and one more change to work out. */
export const SIZE = 100, MAY_LOSE = 10;
export const BEFORE = 90, AFTER = 86;
export const MANY = gate(12, 8, MAY_LOSE);
export const FEW = gate(4, 0, MAY_LOSE);
export const ASKED = gate(10, 6, MAY_LOSE);

type Rule = "no fall" | "shown fall" | "three";
const sim = (rule: Rule, way: "ship" | "stop" | "cant", pick: (row: (typeof data.sim)[number]) => boolean) => {
  const all = data.sim.filter(pick).map((row) => Math.round(100 * row.rules[rule][way]));
  return { low: Math.min(...all), high: Math.max(...all) };
};
/** Cases of 100 tries, from the exact sums on 50 and 100 cases with 6%, 15% and 30% changing by luck. */
export const SIM = {
  /** A rule that ships when the score did not fall stops two equal versions. */
  noFallStops: sim("no fall", "stop", (r) => r.fall === 0),
  /** A rule that stops only a shown fall ships a version 4 cases in 100 worse, with 50 cases. */
  shownShips: sim("shown fall", "ship", (r) => r.fall === 0.04 && r.cases === 50),
  stopsEqual: sim("three", "stop", (r) => r.fall === 0),
  shipsFar: sim("three", "ship", (r) => r.fall === 0.1),
  shipsNear: sim("three", "ship", (r) => r.fall === 0.04),
  /** Two equal versions on 50 cases, of which 30% change by luck. */
  cantEqual: sim("three", "cant", (r) => r.fall === 0 && r.cases === 50 && r.luck === 0.3),
};
