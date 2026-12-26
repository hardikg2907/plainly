import hybrid from "../../data/hybrid-typed.json";
import saved from "../../data/measure-ranges.json";
import { change } from "../../lib/measured";
import { data, placeOf } from "../../lib/search";

export const DRAWS = saved.draws;
export const QUESTIONS = data.questions.length;
const pct = (x: number) => `${Math.round(100 * x)}%`;
const rangeOf = (r: (typeof saved.ranges)["vector"]) => ({ ...r, score: pct(r.hits / r.n), from: pct(r.low), to: pct(r.high) });
export const OLD = rangeOf(saved.ranges.vector);
export const NEW = rangeOf(saved.ranges.joined);
export const CODES = rangeOf(saved.ranges.codes);
export const TYPED = rangeOf(saved.ranges.codes_typed);
export const PLAIN = rangeOf(saved.ranges.plain);
export const TEN = rangeOf(saved.ranges.ten);
export const HUNDRED = rangeOf(saved.ranges.hundred);

/** Four made-up questions for the sum by hand: the place of the right page, and 0 when it is not found. */
export const PLACES = [1, 3, 0, 2];
export const FOUND = PLACES.filter((p) => p > 0 && p <= 3).length;
export const RECALL = FOUND / PLACES.length;
export const MRR = PLACES.reduce((sum, p) => sum + (p ? 1 / p : 0), 0) / PLACES.length;

/** Five made-up results. Their range is small enough to work out exactly, without drawing. */
export const BAG = [1, 1, 1, 1, 0];
const choose = (n: number, k: number): number => (k === 0 ? 1 : (choose(n, k - 1) * (n - k + 1)) / k);
const share = BAG.filter(Boolean).length / BAG.length;
/** How likely each number of right results is in one new test, from 0 right to all right. */
export const CHANCES = Array.from({ length: BAG.length + 1 }, (_, k) => choose(BAG.length, k) * share ** k * (1 - share) ** (BAG.length - k));
/** The smallest number of right results that has at least this part of the tests at or below it. */
const at = (part: number) => { let sum = 0; const k = CHANCES.findIndex((c) => (sum += c) >= part); return k < 0 ? BAG.length : k; };
export const BAG_LOW = at(0.025);
export const BAG_HIGH = at(0.975);

export const CHANGED = { plain: change("meaning", "position", "plain"), code: change("meaning", "position", "code"), all: change("meaning", "position") };

/** For each question of the test set, whether the old and the new search have the right page in the first three. */
export const PAIRS = data.questions.map((_, i) => { const hit = (m: "meaning" | "position") => { const p = placeOf(m, i); return p > 0 && p <= 3; }; return { old: hit("meaning"), now: hit("position") }; });

/** The scores of many new tests from the bag, sorted, one stroke each. The parts follow the exact chances. */
export const STROKES = 200;
export const SORTED = Array.from({ length: STROKES }, (_, i) => { let sum = 0; const k = CHANCES.findIndex((c) => (sum += c) >= (i + 0.5) / STROKES); return k < 0 ? BAG.length : k; });
export const END = STROKES * 0.025;

/** For each code, whether hybrid search has its page in the first three: as on the page, as “E781”, and as “E781” after the repair. */
const inTop = (way: string, field: "joined" | "splitJoined") => hybrid.typed.filter((r) => r.way === way).map((r) => r[field] > 0 && r[field] <= 3);
export const AS_WRITTEN = inTop("written", "joined");
export const AS_TYPED = inTop("joined", "joined");
export const AFTER_REPAIR = inTop("joined", "splitJoined");
export const REPAIRED = AFTER_REPAIR.filter(Boolean).length;

/** Three of the codes typed without the hyphen, as they were tested. */
export const UNTYPED = hybrid.typed.filter((r) => r.way === "joined").slice(0, 3).map((r) => r.question);
