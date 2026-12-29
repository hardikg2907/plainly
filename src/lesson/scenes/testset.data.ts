/** What the lesson on error analysis and its pictures read from the graded replies, and the sums on them. */
import data from "../../data/testset.json";

export const { messages: MESSAGES, graded: GRADED, out: SET_ASIDE, bad: FAILED, kinds: KINDS, names: MODES, twice: TWICE, noneClaims: NONE_CLAIMS, system: SYSTEM, followed: FOLLOWED, line: LINE } = data;

/** Say values: what one failure costs the shop. They are a choice, and no measurement. */
export const HARM: Record<string, number> = { "empty promise": 5, "wrong yes or no": 3, "not on the page": 3, "wrong rule": 3, "wrong count": 3 };
const weighed = MODES.map((m) => ({ name: m.name, count: m.count, harm: HARM[m.name]!, weight: m.count * HARM[m.name]! }));
export const BY_WEIGHT = [...weighed].sort((a, b) => b.weight - a.weight);

/** Say numbers: two people mark the same 20 replies. */
export const TWO = { pass: 14, fail: 2, mine: 2, yours: 2 };
/** The same agreement, when half of the replies pass. */
export const HALF = { pass: 8, fail: 8, mine: 2, yours: 2 };
function kappaOf({ pass, fail, mine, yours }: typeof TWO) {
  const all = pass + fail + mine + yours;
  const seen = (pass + fail) / all, a = (pass + mine) / all, b = (pass + yours) / all;
  const bothPass = a * b, bothFail = (1 - a) * (1 - b), luck = bothPass + bothFail;
  return { all, seen, a, b, bothPass, bothFail, luck, kappa: (seen - luck) / (1 - luck) };
}
export const K = kappaOf(TWO);
export const H = kappaOf(HALF);

/** The share of all replies with an empty promise, to one place, as the lesson counts with it. */
export const PROMISE_SHARE = Math.round((10 * MODES.find((m) => m.name === "empty promise")!.count) / GRADED) / 10;
/** The probability that 3 and 20 replies, picked by chance, hold none of it. */
export const NONE3 = (1 - PROMISE_SHARE) ** 3, NONE20 = (1 - PROMISE_SHARE) ** 20;
