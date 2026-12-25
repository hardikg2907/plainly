import saved from "../../data/measure-ranges.json";
import { change } from "../../lib/measured";

export const DRAWS = saved.draws;
const pct = (x: number) => `${Math.round(100 * x)}%`;
const rangeOf = (r: (typeof saved.ranges)["vector"]) => ({ ...r, score: pct(r.hits / r.n), from: pct(r.low), to: pct(r.high) });
export const OLD = rangeOf(saved.ranges.vector);
export const NEW = rangeOf(saved.ranges.joined);
export const CODES = rangeOf(saved.ranges.codes);
export const TYPED = rangeOf(saved.ranges.codes_typed);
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
