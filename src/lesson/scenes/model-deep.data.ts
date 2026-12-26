import logits from "../../../public/data/model_logits.json";
import deep from "../../data/model-deep.json";
import model from "../../data/model.json";

// Only plain values: the build keeps them and leaves the files that they come from.
const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
const share = (list: number[]) => list.map((x) => x / sum(list));
const percent = (x: number) => `${(100 * x).toFixed(1)}%`;
const num = (x: number) => x.toLocaleString("en-US", { maximumFractionDigits: 2 });

const first = model.next[0]!.words.slice(0, 3);
const P = first.map((w) => w.p), squares = P.map((p) => p * p), roots = P.map(Math.sqrt);
/** The longest bar of a number that is not yet a chance. */
const TOP = 0.7;
/** One list for each thought: the calculation of a word, the length of its bar, and the number at its end. */
export const SHARPEN = [
  P.map((p) => ({ calc: "", bar: p / 100, value: `${p}%` })),
  P.map((p, i) => ({ calc: `${p} × ${p} =`, bar: (TOP * squares[i]!) / squares[0]!, value: num(squares[i]!) })),
  share(squares).map((s, i) => ({ calc: `${num(squares[i]!)} ÷ ${num(sum(squares))} =`, bar: s, value: percent(s) })),
  P.map((p, i) => ({ calc: `√${p} =`, bar: (TOP * roots[i]!) / roots[0]!, value: num(roots[i]!) })),
  share(roots).map((s, i) => ({ calc: `${num(roots[i]!)} ÷ ${num(sum(roots))} =`, bar: s, value: percent(s) })),
];
export const WORDS = first.map((w) => w.w);

/** Made-up scores, one of them below zero, and what dividing by their total gives. */
const ODD = [3, 1, -2];
export const DIVIDED = ODD.map((score, i) => ({ word: WORDS[i]!, score, total: sum(ODD), share: (100 * score) / sum(ODD) }));

/** Made-up scores, small enough to work out by hand. */
const MADE = [2, 1, 0], raised = MADE.map(Math.exp);
export const SOFT = MADE.map((score, i) => ({ word: WORDS[i]!, score, raised: num(+raised[i]!.toFixed(1)), chance: percent(share(raised)[i]!), about: `${Math.round(100 * share(raised)[i]!)}%` }));
export const SOFT_TOTAL = sum(raised).toFixed(1);
export const BELOW_ZERO = [-2, 0, 2].map((score) => ({ score, raised: num(+Math.exp(score).toFixed(Math.exp(score) < 1 ? 2 : 1)) }));

export const STRIP = [0.7, 0.2, 0.1].map((chance, i) => ({ word: WORDS[i]!, chance }));
export const BALL = 0.4;

const right = (filters: string, T: number) => deep.sweep.totals.find((r) => r.filters === filters && r.T === T)!.right;
export const QUESTIONS = deep.sweep.questions;
export const TRIES = deep.sweep.totals[0]!.of / deep.sweep.questions.length;
export const RIGHT = { cold: right("pure", 0), warm: right("pure", 1), hot: right("pure", 2), cut: right("cut", 2) };

export const SAMPLE = deep.sweep.sample.split("\n")[0]!;
const RARE_PERCENT = 0.01;
export const RARE = { be: P[0]!, rare: RARE_PERCENT, before: num(P[0]! / RARE_PERCENT), after: num(Math.round(Math.sqrt(P[0]! / RARE_PERCENT))) };

const listed = Object.entries(logits);
const chancesAt = (T: number) => share(listed.map(([, x]) => Math.exp(x / T)));
/** The likeliest words after the first gap, with the chance that the model reports. */
export const LISTED = listed.map(([word, x]) => ({ word, chance: Math.exp(x) }));
export const HOT = chancesAt(2);
export const HOT_BE = `${Math.round(100 * HOT[0]!)}%`;
export const PICKS = { all: deep.first.picks, be: deep.first.samples["2"].be, outside: deep.first.samples["2"].outside };

export const LIMIT = 0.95;
/** How many words top-p keeps here: it adds from the top until the limit is reached. */
export const KEPT = LISTED.findIndex((_, i) => sum(LISTED.slice(0, i + 1).map((w) => w.chance)) >= LIMIT) + 1;

export const PIECES = deep.pieces.map(([text, chance]) => ({ text: text as string, chance: chance as number }));
export const WHOLE = percent(PIECES.reduce((a, p) => a * p.chance, 1));
const sure = (answer: string) => deep.sure.find((r) => r.answer === answer)!;
export const DOUBTS = ["White", "Yamoussoukro"].map((answer) => ({ answer, question: sure(answer).q, percent: Math.round(100 * sure(answer).chance), right: sure(answer).right as boolean }));
