import type * as Core from "../lib/store";
import { readLink } from "../lib/project-link";
import { stepName } from "../lib/steps";

export { gapParts } from "./gap-parts";

/*
 * The record of an account: the progress as the site saves it, with the time of each entry. The site itself never sees it.
 * The server reads it with this file too, so it needs no browser and no content. record.test.ts says when the site saves something that is missing here.
 */

export const GAPS = [2, 5, 12, 30];
export const MAX_TEXT = 4000, MAX_WORK = 20_000, MAX_MARKS = 200, MAX_KEPT = 5, MAX_UNDONE = 5;

export type { Built, Draft, Gaps, MarkKind } from "../lib/store";
type Draft = Core.Draft;
/** `at` is the moment, which also tells two equal answers apart. */
export interface Mark extends Core.Mark { at?: number }
export interface SavedRound extends Omit<Core.SavedRound, "days"> { days: (Core.SavedRound["days"][number] & { at?: number })[] }
/** The text of a drill, or the code of a build. With `on`, it belongs to this start text. */
export interface Work { text: string; on?: string }
/** A text that another device replaced. The reader decides. */
export interface Kept extends Work { at: number }
export interface Progress extends Omit<Core.Progress, "lessons" | "marks" | "rounds"> {
  /** `n` is the place of the step when it was saved, only to compare it with another device. A finished lesson has none. */
  lessons: Record<string, Core.Progress["lessons"][string] & { n?: number }>;
  marks: Record<string, Mark[]>;
  rounds: Record<string, SavedRound>;
  /** When each entry last changed, in milliseconds. An entry that is gone keeps its time, so that it stays gone. The keys are listed in merge-progress.ts. */
  times: Record<string, number>;
  /** The last "Start over" or import. The entries of an import have times up to `to`. `texts` is the last one that took the texts of drills and builds with it. */
  cleared: { at: number; day: string; to?: number; texts?: number } | null;
  /** The times of the last clears that were undone, the newest first. */
  undone: number[];
  /** The texts that the site saves under keys of their own. */
  work: Record<string, Work>;
  /** The key is "draft.<key>" or "work.<id>", and the newest text stands first. */
  kept: Record<string, Kept[]>;
}
export const empty = (): Progress => ({ v: 1, started: null, planDays: [1, 4, 6], plans: [], activeDays: [], lessons: {}, marks: {}, due: {}, drills: {}, drillDays: {}, projects: {}, links: {}, drafts: {}, rounds: {}, builds: {}, gaps: {}, times: {}, cleared: null, undone: [], work: {}, kept: {} });

const STAGES = ["write", "compare", "cases", "done"] as const, ROUND_END = 6;
const isObj = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);
const isDay = (x: unknown): x is string => typeof x === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x);
const text = (x: unknown, most = MAX_TEXT) => (typeof x === "string" ? x.slice(0, most) : "");
const int = (x: unknown, lo: number, hi = Number.MAX_SAFE_INTEGER) => (typeof x === "number" && Number.isInteger(x) && x >= lo && x <= hi ? x : null);
/** This number of `x`, when it is there and fits. Without limits it is a time. */
const some = (x: Record<string, unknown>, key: string, lo = 1, hi?: number): object => ((hi ? int(x[key], lo, hi) : time(x[key])) === null ? {} : { [key]: x[key] });
/** Up to the year 9999, so that every time is also a date. */
const time = (x: unknown) => int(x, 1, 253_402_300_799_999);
/** The names that a text can have. */
export const isName = (id: string) => PATH.test(id) && !id.split(".").some((part) => part in {});
const NAME = /^[a-z0-9-]{1,40}$/, PATH = /^[a-z0-9-]{1,40}(\.[a-z0-9-]{1,40}){0,5}$/;
function entries<T>(x: unknown, read: (v: unknown, key: string) => T | null, form = NAME, most = 500): Record<string, T> {
  const out: Record<string, T> = {};
  if (isObj(x)) for (const [k, v] of Object.entries(x).slice(0, most)) {
    // A name that every object has is refused.
    if (!form.test(k) || !isName(k)) continue;
    const r = read(v, k);
    if (r !== null) out[k] = r;
  }
  return out;
}

type Read<T> = (v: unknown) => T | null;
const object = <T,>(read: (v: Record<string, unknown>) => T | null): Read<T> => (v) => (isObj(v) ? read(v) : null);
const list = <T,>(v: unknown, read: Read<T>, most: number) => (Array.isArray(v) ? v.slice(0, most).map(read).filter((i): i is T => i !== null) : []);
const numbers = (v: unknown, hi: number, most: number) => list(v, (n) => int(n, 0, hi), most);
const different = (v: unknown, hi: number, most: number) => [...new Set(numbers(v, hi, most))];
const day: Read<string> = (v) => (isDay(v) ? v : null);
const days = (v: unknown, most: number) => [...new Set(list(v, day, most))].sort();
const weekdays = (v: unknown) => different(v, 6, 7).sort();
const on = (v: Record<string, unknown>) => (typeof v.on === "string" ? { on: text(v.on, MAX_WORK) } : {});
/** The first one tells how it began, and the newest ones count. */
const newest = <T,>(all: T[]) => (all.length > MAX_MARKS ? [all[0]!, ...all.slice(1 - MAX_MARKS)] : all);

/** Reads saved or imported data field by field, and drops anything that does not fit. */
export const clean: Read<Progress> = object((x) => (x.v !== 1 ? null : {
  v: 1,
  started: day(x.started),
  planDays: weekdays(x.planDays),
  plans: list(x.plans, object((v) => (isDay(v.until) ? { until: v.until, days: weekdays(v.days) } : null)), 500).sort((a, b) => a.until.localeCompare(b.until)),
  activeDays: days(x.activeDays, 4000),
  lessons: entries(x.lessons, object((v) => ({ step: stepName(v.step), done: day(v.done), ...some(v, "beat", 1, 40), ...some(v, "n", 0, 99) }))),
  marks: entries(x.marks, (v) => newest(list(v, object((m) => {
    if (!isDay(m.day) || !["lesson", "cold"].includes(m.kind as string)) return null;
    const of = int(m.of, 1, 10), got = int(m.got, 0, 10);
    return of === null || got === null || got > of ? null : { day: m.day, got, of, kind: m.kind as Mark["kind"], text: text(m.text), ...(m.cases === true ? { cases: true as const } : {}), ...some(m, "at") };
  }), 5000))),
  due: entries(x.due, object((v) => (isDay(v.day) ? { day: v.day, gap: int(v.gap, 0, GAPS.length - 1) ?? 0 } : null))),
  drills: entries(x.drills, day),
  drillDays: entries(x.drillDays, (v) => days(v, 400)),
  projects: entries(x.projects, (v) => numbers(v, 99, 100)),
  links: entries(x.links, readLink),
  drafts: entries(x.drafts, object((v) => {
    if (!isDay(v.day) || !STAGES.includes(v.stage as Draft["stage"])) return null;
    const picks = numbers(v.picks, 9, 3), said = different(v.said, 19, 20);
    return { day: v.day, stage: v.stage as Draft["stage"], text: text(v.text), set: int(v.set, 0, 2) ?? 0, picks, at: Math.min(int(v.at, 0, 2) ?? 0, picks.length), ...(said.length ? { said } : {}) };
  })),
  rounds: entries(x.rounds, object((v) => {
    const picks = numbers(v.picks, 2, 3);
    const results = new Map(list(v.days, object((d) => { const got = int(d.got, 0, 3); return isDay(d.day) && got !== null ? [d.day, { day: d.day, got, ...some(d, "at") }] as const : null; }), 400));
    // Nobody stands behind a question that has no reply yet.
    const furthest = picks.length === 3 ? ROUND_END : 2 * picks.length + 1;
    return { step: Math.min(int(v.step, 0, ROUND_END) ?? 0, furthest), picks, days: [...results.values()].sort((a, b) => a.day.localeCompare(b.day)) };
  })),
  builds: entries(x.builds, object((v) => entries(v, (how) => (how === "passed" || how === "shown" ? how : null)))),
  gaps: entries(x.gaps, object((v) => entries(v, object((g) => {
    // An entry that does not fit becomes empty and stays, because its place says which part it belongs to.
    const texts = (y: unknown) => list(y, (part) => list(part, (t) => (typeof t === "string" ? t.slice(0, 200).replace(/[\r\n]/g, " ") : ""), 9), 9);
    // The page itself never opens a part behind the first open one, see fitting() in lesson/gaps.ts.
    return { at: int(g.at, 0, 9) ?? 0, typed: texts(g.typed), right: texts(g.right), shown: different(g.shown, 8, 9), ...(g.alone === true ? { alone: true as const } : {}) };
  })))),
  times: entries(x.times, time, PATH, 20_000),
  cleared: object((c) => (isDay(c.day) && time(c.at) ? { at: c.at as number, day: c.day, ...some(c, "to"), ...some(c, "texts") } : null))(x.cleared),
  undone: [...new Set(list(x.undone, time, 50))].sort((a, b) => b - a).slice(0, MAX_UNDONE),
  work: entries(x.work, object((v) => ({ text: text(v.text, MAX_WORK), ...on(v) })), PATH),
  kept: entries(x.kept, (v) => list(v, object((k) => (k.text ? { text: text(k.text, MAX_WORK), at: time(k.at) ?? 0, ...on(k) } : null)), MAX_KEPT), PATH),
}));
