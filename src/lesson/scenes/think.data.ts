/** What the lesson on reasoning models reads from the recorded answers. */
import data from "../../data/think.json";

type Answer = { id: string; run: number; ok: boolean; end: string; sign: boolean; blank: boolean; tokens: number; thought: number; stop: string; seconds: number };
const runs = data.runs as Record<string, Answer[]>;

const median = (numbers: number[]) => {
  const sorted = [...numbers].sort((a, b) => a - b);
  const half = sorted.length / 2;
  return Math.round((sorted[Math.ceil(half) - 1]! + sorted[Math.floor(half)]!) / 2);
};

export const OURS = data.models.ours;
export const OTHER = data.models.other;
export const ONLY = data.ways.only;
export const STEPS = data.ways.steps;

/* Sums of 2 to 5 prices. */
export const SUM = data.sums.find((s) => s.id === "sum3-00")!;
export const [SUM_A, SUM_B, SUM_C] = SUM.question.match(/\d{3}/g)!.map(Number) as [number, number, number];
export const SUM_WRONG = data.shown["sum-only"].content;
export const SUM_STEPS_TEXT = data.shown["sum-steps"].content;
export const SUMS_EACH = data.sums.filter((s) => s.count === 2).length;
const ofCount = (name: string, count: number) => runs[name]!.filter((a) => a.id.startsWith(`sum${count}-`));
export const COUNTS = [2, 3, 4, 5];
export const ONLY_RIGHT = COUNTS.map((n) => ofCount("sum-only", n).filter((a) => a.ok).length);
export const STEPS_RIGHT = COUNTS.map((n) => ofCount("sum-steps", n).filter((a) => a.ok).length);
export const SUM_TOKENS = median(runs["sum-only"]!.map((a) => a.tokens));
export const SUM_STEPS_TOKENS = median(runs["sum-steps"]!.map((a) => a.tokens));
const answers = new Map(data.sums.map((s) => [s.id, s.answer]));
const lastDigit = (text: string) => (text.replace(/,/g, "").match(/\d+/g)?.at(-1) ?? "").slice(-1);
/** The wrong answers for three prices, and how many of them still end in the right digit. */
const wrong = ofCount("sum-only", 3).filter((a) => !a.ok);
export const SUM3_WRONG = wrong.length;
export const SUM3_WRONG_LAST = wrong.filter((a) => lastDigit(a.end) === answers.get(a.id)!.slice(-1)).length;

/* The lamp: one question with several steps. */
export const LAMP = data.questions.find((q) => q.id === "several-01")!;
export const LAMP_ONLY = data.shown.only.content;
export const LAMP_THOUGHT = data.shown.thinking.thinking;
export const LAMP_ANSWER = data.shown.thinking.content;
const lamp = (name: string) => runs[name]!.find((a) => a.id === LAMP.id && a.run === 1)!;
export const LAMP_TOKENS = lamp("thinking").tokens;
export const LAMP_SECONDS = Math.round(lamp("thinking").seconds);
export const LAMP_ONLY_TOKENS = lamp("only").tokens;
/** One line of the thoughts, as the model wrote it. */
const line = (start: string) => LAMP_THOUGHT.match(new RegExp(`${start}[^.\\n]*\\.`))![0];
export const THOUGHT_FIRST = line("First, 10% of");
export const THOUGHT_SUM = line("So 36 \\* 2");
export const THOUGHT_DOUBT = line("Hmm, but maybe");

/* Three kinds of question, with the answer alone, with steps first and with thinking. */
export type Kind = "read" | "one" | "several";
export const KINDS: Kind[] = ["read", "one", "several"];
export const EACH = data.questions.filter((q) => q.group === "read").length;
const ofKind = (name: string, kind: Kind) => runs[name]!.filter((a) => a.id.startsWith(`${kind}-`));
const runsOf = (name: string, kind: Kind) => [...new Set(ofKind(name, kind).map((a) => a.run))];
/** Right answers of 32. The questions with several steps ran twice, so this is the mean of both runs. */
const right = (name: string, kind: Kind) => ofKind(name, kind).filter((a) => a.ok).length / runsOf(name, kind).length;
const tokens = (name: string, kind: Kind) => median(ofKind(name, kind).map((a) => a.tokens));
const table = (f: (name: string, kind: Kind) => number) => ({
  only: Object.fromEntries(KINDS.map((k) => [k, f("only", k)])) as Record<Kind, number>,
  steps: Object.fromEntries(KINDS.map((k) => [k, f("steps", k)])) as Record<Kind, number>,
  thinking: Object.fromEntries(KINDS.map((k) => [k, f("thinking", k)])) as Record<Kind, number>,
});
export const RIGHT = table(right);
export const TOKENS = table(tokens);
/** Questions that thinking got right in a larger share of runs than steps first did, and in a smaller share. */
const paired = (kind: Kind, sign: 1 | -1) =>
  data.questions.filter((q) => q.group === kind).filter((q) => {
    const share = (name: string) => {
      const mine = runs[name]!.filter((a) => a.id === q.id);
      return mine.filter((a) => a.ok).length / mine.length;
    };
    return sign * (share("thinking") - share("steps")) > 0;
  }).length;
export const BETTER = { one: paired("one", 1), several: paired("several", 1) };
export const WORSE = { one: paired("one", -1), several: paired("several", -1) };
/** Answers to the questions with several steps that hold a calculation, though the prompt asked for the answer only. */
export const ONLY_SUMS = ofKind("only", "several").filter((a) => a.run === 1 && a.sign).length;

/* What a lower limit would have left of the long thinking runs. */
export const LIMITS = [256, 512, 1024, 2048, 4096];
/** The two marks that close the thinking and the answer take about this many tokens. */
const MARKS = 3;
/** A reply with this limit holds no answer: the thinking reached the limit first. */
const empty = (a: Answer, limit: number) => a.thought + MARKS > limit || (a.thought + MARKS === limit && a.tokens > limit);
const several = (run: number) => ofKind("thinking", "several").filter((a) => a.run === run);
export const EMPTY = LIMITS.map((limit) => several(1).filter((a) => empty(a, limit)).length);
export const EMPTY_AGAIN = LIMITS.map((limit) => several(2).filter((a) => empty(a, limit)).length);

const ours = runs["ours-thinking"]!;
export const OURS_RUN = ours.length;
export const OURS_EMPTY = ours.filter((a) => a.blank).length;
export const OURS_RIGHT = ours.filter((a) => a.ok).length;
export const OURS_LIMIT = data.settings["qwen3.5:2b"].on.num_predict;
