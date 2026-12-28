/** What the lesson on reasoning models reads from the recorded answers. */
import data from "../../data/think.json";

type Answer = { id: string; run: number; ok: boolean; end: string; sign: boolean; blank: boolean; checks: boolean; tokens: number; thought: number; stop: string; seconds: number };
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
export const LAMP_THOUGHT_TOKENS = lamp("thinking").thought;
/** One line of the thoughts, as the model wrote it. */
const line = (start: string) => LAMP_THOUGHT.match(new RegExp(`${start}[^.\\n]*\\.`))![0];
export const THOUGHT_FIRST = line("First, 10% of");
export const THOUGHT_SUM = line("So 36 \\* 2");
export const THOUGHT_DOUBT = line("Hmm, but maybe");

/* Three groups of question, with the answer alone, with steps first and with thinking. */
export type Group = "read" | "one" | "several";
/** The four kinds of question with several steps. */
export type Kind = "refunds" | "shipping" | "dates" | "parcels";
const GROUPS: Group[] = ["read", "one", "several"];
const KINDS: Kind[] = ["refunds", "shipping", "dates", "parcels"];
const questions = data.questions as { id: string; group: Group; kind: string; question: string; answer: string }[];
export const EACH = questions.filter((q) => q.group === "read").length;
/** One real question of each group and of each kind, for the pictures. */
const first = (id: string) => questions.find((q) => q.id === id)!.question;
export const EXAMPLES = { read: first("read-01"), one: first("one-01"), refunds: first("several-07"), shipping: first("several-13"), dates: first("several-24"), parcels: first("several-26") };
const inGroup = (group: Group | Kind) => new Set(questions.filter((q) => q.group === group || q.kind === group).map((q) => q.id));
const answersTo = (name: string, group: Group | Kind) => {
  const ids = inGroup(group);
  return runs[name]!.filter((a) => ids.has(a.id));
};
const table = <K extends string>(keys: K[], f: (name: string, key: K) => number) => ({
  only: Object.fromEntries(keys.map((k) => [k, f("only", k)])) as Record<K, number>,
  steps: Object.fromEntries(keys.map((k) => [k, f("steps", k)])) as Record<K, number>,
  thinking: Object.fromEntries(keys.map((k) => [k, f("thinking", k)])) as Record<K, number>,
});
const both = [...GROUPS, ...KINDS];
/** Right answers, and answers in all. The questions with several steps ran twice, so they have two answers each. */
export const RIGHT = table(both, (name, k) => answersTo(name, k).filter((a) => a.ok).length);
export const ASKED = table(both, (name, k) => answersTo(name, k).length).steps;
/** The output tokens of a typical answer: the middle one. */
export const TOKENS = table(both, (name, k) => median(answersTo(name, k).map((a) => a.tokens)));
/** Answers that hold a word such as “wait” or “let me check”. */
export const CHECKED = answersTo("thinking", "several").filter((a) => a.checks).length;
export const CHECKED_STEPS = answersTo("steps", "several").filter((a) => a.checks).length;
/** Answers to the questions with several steps that hold a calculation, though the prompt asked for the answer only. */
export const ONLY_SUMS = [1, 2].map((run) => answersTo("only", "several").filter((a) => a.run === run && a.sign).length);

/* One question about dates, and what was written on the way to each answer. */
export const DATE = questions.find((q) => q.id === "several-24")!;
export const DATE_STEPS = data.shown["date-steps"].content;
export const DATE_THOUGHT = data.shown["date-thinking"].thinking;
export const DATE_THOUGHT_ANSWER = data.shown["date-thinking"].content;
export const DATE_WRONG = data.shown["date-wrong"].content;
export const DATE_WRONG_RIGHT = questions.find((q) => q.id === "several-20")!.answer;
/** Lines as the models wrote them. */
const quote = (text: string, pattern: RegExp) => pattern.exec(text)![0];
export const STEPS_SLIP = quote(DATE_STEPS, /It arrives 8 days after[^.]*\./);
export const STEPS_END = quote(DATE_STEPS, /September \d+/);
export const THOUGHT_CHECK = quote(DATE_THOUGHT, /24 \+ 7 days is August 31st, then 8 days is September 1st/);
export const THOUGHT_END = DATE_THOUGHT_ANSWER.trim();

/* What a lower limit would have left of the long thinking runs. */
export const LIMITS = [256, 512, 1024, 2048, 4096];
/** The marks around the thinking take about this many tokens, and they count toward the limit too. */
const MARKS = 4;
/** A reply with this limit holds no answer: the thinking and its marks fill the limit. */
const empty = (a: Answer, limit: number) => a.thought + MARKS >= limit;
const several = (run: number) => answersTo("thinking", "several").filter((a) => a.run === run);
export const EMPTY = LIMITS.map((limit) => several(1).filter((a) => empty(a, limit)).length);
export const EMPTY_AGAIN = LIMITS.map((limit) => several(2).filter((a) => empty(a, limit)).length);
/** Replies that hold the start of an answer and not its end. */
export const CUT = LIMITS.map((limit) => several(1).filter((a) => !empty(a, limit) && (a.tokens > limit || a.stop === "length")).length);

const ours = runs["ours-thinking"]!;
export const OURS_RUN = ours.length;
export const OURS_EMPTY = ours.filter((a) => a.blank).length;
export const OURS_RIGHT = ours.filter((a) => a.ok).length;
export const OURS_LIMIT = data.settings["qwen3.5:2b"].on.num_predict;

/* What the pictures draw, one box or one bar for each answer. */
export const SUMS3 = ofCount("sum-only", 3).map((a) => ({ ok: a.ok, last: lastDigit(a.end), same: lastDigit(a.end) === answers.get(a.id)!.slice(-1) }));
export const SUMS2 = ofCount("sum-only", 2).map((a) => a.ok);

const kindOf = new Map(questions.map((q) => [q.id, q.kind as Kind]));
const run = (name: string, id: string, at: number) => runs[name]!.find((a) => a.id === id && a.run === at)!;
/** The answers to the questions with several steps, one for each question and run. The order mixes the kinds, so that a wall of them does not give the kinds away. */
const inOrder = runs.thinking!.filter((a) => kindOf.get(a.id) && inGroup("several").has(a.id));
export const WALL = inOrder
  .map((_, i) => inOrder[(i * 23) % inOrder.length]!)
  .map((a) => ({ key: `${a.id}-${a.run}`, kind: kindOf.get(a.id)!, steps: run("steps", a.id, a.run).ok, thinking: a.ok, checks: a.checks }));
export const KIND_NAMES = KINDS;

/** The long runs of the first pass, one for each question, in the order of the kinds. */
export const LONG = several(1).map((a) => ({ kind: kindOf.get(a.id)!, thought: a.thought, empty: empty(a, 1024), cut: !empty(a, 1024) && a.tokens > 1024 }));
export const LONGEST = Math.max(...LONG.map((a) => a.thought));
/** The thinking tokens of a typical reply for each kind of question with several steps. */
export const THOUGHT_BY_KIND = KINDS.map((k) => ({ kind: k, tokens: median(answersTo("thinking", k).map((a) => a.thought)) }));
export const OURS_EACH = ours.map((a) => (a.blank ? null : a.ok));

/* The calendar of the date question, as days of August, so that 1 September is day 32. */
const day = (written: string) => Number(/\d+/.exec(written)![0]) + (written.includes("September") ? 31 : 0);
const spans = [...DATE.question.matchAll(/(\d+) days/g)].map((m) => Number(m[1])) as [number, number, number];
const ordered = Number(/(\d+) August/.exec(DATE.question)![1]);
export const CAL = {
  ordered,
  shipped: ordered + spans[0],
  arrives: ordered + spans[0] + spans[1],
  last: ordered + spans[0] + spans[1] + spans[2],
  /** Where the answer with steps first put the arrival and the end. */
  slip: day(quote(STEPS_SLIP, /August \d+/)),
  slipEnd: day(STEPS_END),
  until: spans[2],
};
/** Lines of the thoughts that checked again and again. */
export const WRONG_CHECKS = data.shown["date-wrong"].thinking.match(/(Wait, but let me confirm\.|But let me check again\.|But let me make sure[^.]*\.)/g)!;

/** Five tries of a model that is right 70 times in 100, drawn with a fixed seed. */
export const TRIES = (() => {
  let seed = 7;
  const next = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  return Array.from({ length: 5 }, () => next() < 0.7);
})();
