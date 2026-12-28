/** What the lesson on model choice reads from the recorded answers of six small models. */
import data from "../../data/choose.json";

const model = (name: string) => data.models.find((m) => m.name === name)!;

export const MODELS = data.models;
export const GRANITE = model("granite4.2:3b");
export const LLAMA = model("llama3.2:3b");
export const OURS = model("qwen3.5:2b");
export const QWEN = model("qwen3:1.7b");
export const PHI = model("phi4-mini:3.8b");
export const GEMMA = model("gemma3:1b");
/** By right answers of the test, the most first. */
export const BY_RIGHT = [...data.models].sort((a, b) => b.right - a.right);

/** By score on the list. Every picture of the six keeps this order. */
export const ROWS = [...data.models].sort((a, b) => b.public - a.public);
/** Each name without its size, so that it fits a row on a phone. */
export const CALLED: Record<string, string> = Object.fromEntries(data.models.map((m) => [m.name, m.name.split(":")[0]!]));
export const TEAMS = data.teams;
export const COUNTED = data.counted;
export const SAFETY_RULE = data.safety_rule;
export const TESTED = data.messages;
export const CLOSE_PAIR = data.close_pair;
export const MISTAKE = data.mistake_euros;
export const SAFETY_N = data.safety_messages;
export const BAR = data.limits;
export const SHORT = data.short;
export const LONG = data.long;
/** The first line and the second one of the long answer that the lesson shows. */
export const LONG_START = data.long.example.answer.split("\n").filter(Boolean).slice(0, 2);
export const HALVES = data.halves;
/** Two models on the same messages, with the examples and without them. */
export const PAIR_TEST = data.pair;
export const SAFETY_PAIR = data.safety_pair;
export const CASCADE = data.cascade;
export const WEAK = data.weak_cascade;
/** A safety message that all six send to another team. */
export const MISSED = data.all_wrong.find((m) => m.team === "safety")!;
/** One that the word check can’t catch: all six say returns. */
export const STILL_MISSED = data.all_wrong.find((m) => m.text.includes("another store"))!;
export const ALL_WRONG = data.all_wrong.length;

/** Cost and mistakes by hand, for 1,000 messages. The numbers are an example. */
export const HAND = { small: { calls: 0.2, wrong: 80 }, large: { calls: 2, wrong: 20 }, mistake: 1, cheap: 0.01 };
/** Twenty times in seconds, for p95 by hand. */
export const TIMES = [0.3, 0.3, 0.3, 0.3, 0.3, 0.4, 0.4, 0.4, 0.4, 0.4, 0.4, 0.5, 0.5, 0.5, 0.5, 0.6, 0.6, 0.7, 1.8, 2.9];
export const TIMES_MIDDLE = (TIMES[TIMES.length / 2 - 1]! + TIMES[TIMES.length / 2]!) / 2;
export const TIMES_MEAN = TIMES.reduce((a, b) => a + b, 0) / TIMES.length;
export const TIMES_P95 = TIMES[Math.ceil((TIMES.length * 95) / 100) - 1]!;
export const UNDER_MEAN = TIMES.filter((t) => t < TIMES_MEAN).length;
/** A cascade by hand: the price of a small and of a large call, and the share that goes on. */
export const PAIR = { small: 1, large: 10, share: 0.2 };
