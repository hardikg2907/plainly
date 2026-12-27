import { OWN_LM } from "@/content/lessons/training-own";
import data from "@/data/training.json";

// Only plain values: the build keeps them and leaves the file that they come from. The pictures of `training` read them.
const { hand, build, little, transformer, better, rate_one } = data;
const lm = transformer[0]!, pages = little[0]!;

export const PARAMETERS = `${Math.round(lm.parameters / 1000)},000`;
export const BEFORE = lm.before[0]!.slice("Your lamp".length, 50);
export const LAST = lm.last[0]!.slice("Your lamp".length, 90);
export const BLIND = build.blind, LM_START = lm.curve[0]!.train, LM_END = lm.curve.at(-1)!.train, STEPS_LM = lm.curve.at(-1)!.step;
export const LM_TRAIN = lm.curve.map((r) => [r.step, r.train]);
export const LM_KEPT = lm.curve.map((r) => [r.step, r.kept_lesson]);
export const LM_BEST = Math.min(...lm.curve.map((r) => r.kept_lesson));
export const LM_BEST_STEP = lm.curve.find((r) => r.kept_lesson === LM_BEST)!.step;
export const LM_TOKENS = lm.training_tokens;
const setting = (name: string) => Number(OWN_LM.match(new RegExp(`^${name} = (\\d+)`, "m"))![1]);
export const CONTEXT = setting("CONTEXT"), BATCH = setting("BATCH");
export const MIX_TOKENS = build.mix.tokens, MIX = build.mix.groups, MIX_BLIND = build.mix.blind;
export const BETTER = Math.min(...better.flatMap((run) => run.curve.map((r) => r.kept_lesson)));
export const RATE_ONE = rate_one[0]!.curve.map((r) => [r.step, r.train]);
export const VOCABULARY = build.vocabulary, PAIRS = build.pairs;

export const PAGES = pages.pages, KEPT_PAGES = pages.kept.length, SMALL_BLIND = pages.blind, SMALL_VOCABULARY = pages.vocabulary;
export const PAGE_TOKENS = build.tokens.pages, LESSON_TOKENS = build.tokens.lessons;
export const EPOCHS = pages.run.at(-1)!.epoch;
export const TRAIN = pages.run.map((r) => [r.epoch, r.train]);
export const KEPT = pages.run.map((r) => [r.epoch, r.kept]);
export const BEST_EPOCH = pages.run.reduce((a, b) => (b.kept < a.kept ? b : a)).epoch;

const mean = (list: number[]) => list.reduce((sum, x) => sum + x, 0) / list.length;
export const FEW = mean(build.more_text.few), MANY = mean(build.more_text.many);
export const MANY_LOW = Math.min(...build.more_text.many), MANY_HIGH = Math.max(...build.more_text.many);
export const NEAR = build.never_seen[0]!.unseen / build.never_seen[0]!.of, FAR = build.never_seen[3]!.unseen / build.never_seen[3]!.of;
export const FAR_BEFORE = build.never_seen[3]!.before;
export const BACKOFF = build.backoff, KNESER_NEY = build.kneser_ney;
export const LONGER = build.longer_backoff.map((r) => [r.before, r.loss]);
export const MOVED = `${Math.floor(lm.moved * 100)}%`;
/** Four tokens of “Document parsing” and the next one, a group that the counted text never has. A test checks it. */
export const UNSEEN = ["can", "do", "this", "for", "you"];

export const POWERS = hand.powers, TOTAL = hand.total, PROBS = hand.probs, LOSS = hand.loss, NEW_LOSS = hand.new_loss, OTHER_LOSS = hand.other_loss;
export const NUDGE = hand.nudge, GRADIENT = hand.gradient, NEW_LOGITS = hand.new_logits;
export const NEW_PROBS = hand.new_probs;
export const RATE_1 = hand.rates.find((r) => r.rate === 1)!.right, RATE_10 = hand.rates.find((r) => r.rate === 10)!.right;
