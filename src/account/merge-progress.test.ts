import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { saveLink } from "@/build/links";
import { addDays, dayKey } from "@/lib/dates";
import * as store from "@/lib/store";
import { afterClear, afterUndo, changesOf, toCore, toRecord } from "./changes";
import { fewer, latest, mergeProgress, since } from "./merge-progress";
import { clean, empty, type Draft, type Gaps, type Mark, type Progress } from "./progress-data";

const STEPS = vi.hoisted(() => ["page", "map", "ask", "rest", "build", "end"]);
vi.mock("@/content/outline", () => ({ lessonLine: (id: string) => ({ id, question: id, steps: STEPS.map((s) => ({ id: s })) }) }));

/** The start of all tests: 1 December 2026, 9 in the morning. */
const T = new Date(2026, 11, 1, 9).getTime(), HOUR = 3_600_000;
const rec = (over: Partial<Progress>): Progress => ({ ...empty(), ...over });
const draft = (text: string, over: Partial<Draft> = {}): Draft => ({ day: "2026-12-01", stage: "write", text, set: 0, picks: [], at: 0, ...over });
const mark = (day: string, over: Partial<Mark> = {}): Mark => ({ day, got: 3, of: 3, kind: "cold", text: "", cases: true, ...over });
const gaps = (over: Partial<Gaps>): Gaps => ({ at: 0, typed: [], right: [], shown: [], ...over });
/** The result, after a check that the order and a second time change nothing. */
function merge(a: Progress, b: Progress) {
  const copies = JSON.stringify([a, b]), all = mergeProgress(a, b);
  expect(mergeProgress(b, a)).toEqual(all);
  expect(mergeProgress(all, b)).toEqual(all);
  expect(mergeProgress(a, all)).toEqual(all);
  expect(clean(all)).toEqual(all);
  expect(JSON.stringify([a, b])).toBe(copies);
  return all;
}

/** The record that follows the store of the site. */
let record = empty();
const get = () => record;
const replaceAll = (p: Progress) => { record = p; store.replaceAll(toCore(p)); };
const later = () => Math.max(Date.now(), latest(record) + 1);
/** A change in the site. `f` gives back the texts that the site saves beside the store, when they changed. */
function change(f: () => Progress["work"] | void) {
  const from = { ...store.get(), work: record.work }, work = f() ?? record.work;
  const changes = changesOf(record, from, { ...store.get(), work }, { at: later(), own: true });
  if (changes) record = mergeProgress(record, changes);
}
/** With `texts`, the texts of drills and builds go too. */
const clearTo = (p: ReturnType<typeof store.empty>, texts = false) => { store.replaceAll(p); record = afterClear(record, toRecord({ ...p, work: texts ? {} : record.work }), later(), texts ? {} : undefined); };
const startOver = (texts?: boolean) => clearTo(store.empty(), texts), importAll = (p: Progress) => clearTo(toCore(p));
const undoClear = (before: Progress) => { const cut = record.cleared!.at; record = afterUndo(before, record, cut); store.replaceAll(toCore(record)); };

beforeEach(() => { vi.useFakeTimers({ toFake: ["Date"] }); vi.setSystemTime(T); });
afterEach(() => { vi.useRealTimers(); });

/** A record as a reader without times has it today, with something in each field. */
const OLD = {
  v: 1, started: "2026-11-02", planDays: [2, 4], plans: [{ until: "2026-11-10", days: [1, 4, 6] }], activeDays: ["2026-11-02", "2026-11-05", "2026-11-12"],
  lessons: { rag: { step: "", done: "2026-11-02" }, embed: { step: "map", done: null, beat: 2 } },
  marks: { rag: [mark("2026-11-02", { kind: "lesson", text: "first" }), mark("2026-11-05", { got: 2, text: "again" }), mark("2026-11-05", { got: 2, text: "again" })] },
  due: { rag: { day: "2026-11-06", gap: 0 } }, drills: { "two-models": "2026-11-12", old: "2026-11-05" }, drillDays: { "two-models": ["2026-11-05", "2026-11-12"] },
  projects: { "help-centre": [2, 0] }, links: { "help-centre": "https://a.example/old" }, drafts: { "l-embed": draft("half", { stage: "cases", picks: [1], at: 1, said: [2] }) },
  rounds: { rag: { step: 3, picks: [1], days: [{ day: "2026-11-05", got: 2 }] } }, builds: { embed: { build: "shown" } },
  gaps: { embed: { build: gaps({ at: 1, typed: [["a", "b"], ["c"]], right: [["a", "b"]], shown: [0], alone: true }) } },
};

describe("old data", () => {
  it("opens without loss, and stays the same in a merge", () => {
    const p = clean(OLD)!;
    expect(p).toEqual({ ...OLD, times: {}, cleared: null, undone: [], work: {}, kept: {} });
    const all = merge(p, p), sorted = { ...p, projects: { "help-centre": [0, 2] }, drillDays: { ...p.drillDays, old: ["2026-11-05"] } };
    expect(all).toEqual(sorted);
    expect(merge(p, empty())).toEqual(sorted);
    expect(since(p, 0)).toEqual(sorted);
  });
});

describe("the rule of each field", () => {
  it("started: the earlier day", () => expect(merge(rec({ started: "2026-11-05" }), rec({ started: "2026-11-02" })).started).toBe("2026-11-02"));
  it("plans: a new plan on one device changes no old run of the other", () => {
    const a = rec({ planDays: [2], plans: [{ until: "2026-11-10", days: [1, 4, 6] }], times: { "plan.2026-11-10": 5 } });
    const b = rec({ planDays: [3], plans: [{ until: "2026-11-10", days: [1, 4, 6] }, { until: "2026-11-20", days: [5] }], times: { "plan.2026-11-10": 4, "plan.2026-11-20": 9 } });
    expect(merge(a, b)).toMatchObject({ planDays: [3], plans: [{ until: "2026-11-10", days: [1, 4, 6] }, { until: "2026-11-20", days: [2] }] });
    // Chosen on a new device before its first study day.
    const fresh = rec({ planDays: [0], times: { plan: T } });
    expect(merge(rec({ planDays: [2], started: "2026-11-01" }), fresh)).toMatchObject({ planDays: [0], plans: [{ until: new Date(T).toISOString().slice(0, 10), days: [2] }] });
  });
  it("plans: a choice wins against the days that nobody chose", () => expect(merge(rec({ planDays: [2, 3] }), empty()).planDays).toEqual([2, 3]));
  it("study days: all of both", () => expect(merge(rec({ activeDays: ["2026-11-02"] }), rec({ activeDays: ["2026-11-01", "2026-11-02"] })).activeDays).toEqual(["2026-11-01", "2026-11-02"]));
  it("lessons: the earlier day of finishing, which never goes away", () => {
    const done = (day: string | null) => rec({ lessons: { rag: { step: "", done: day } } });
    expect(merge(done("2026-11-05"), done("2026-11-02")).lessons.rag!.done).toBe("2026-11-02");
    expect(merge(done(null), done("2026-11-02")).lessons.rag!.done).toBe("2026-11-02");
    expect(merge({ ...done("2026-11-02"), times: { "lesson.rag": 1 } }, { ...empty(), times: { "lesson.rag": 9 } }).lessons.rag!.done).toBe("2026-11-02");
  });
  it("lessons: the further place until the lesson is finished, and then the newer one", () => {
    const at = (step: string, n: number | undefined, t: number, done: string | null = null, beat?: number) => rec({ lessons: { rag: { step, done, ...(beat ? { beat } : {}), ...(n ? { n } : {}) } }, times: { "lesson.rag": t } });
    expect(merge(at("far", 9, 1), at("near", 2, 5)).lessons.rag).toEqual({ step: "far", n: 9, done: null });
    expect(merge(at("far", 9, 1, null, 3), at("far", 9, 5)).lessons.rag).toEqual({ step: "far", n: 9, beat: 3, done: null });
    expect(merge(at("", undefined, 3, "2026-11-02"), at("back", undefined, 5, "2026-11-04")).lessons.rag).toEqual({ step: "back", done: "2026-11-02" });
    expect(merge(at("", undefined, 3, "2026-11-02"), at("far", 9, 5)).lessons.rag).toEqual({ step: "", done: "2026-11-02" });
  });
  it("answers: all of both in order, and equal ones without a time once", () => {
    const old = mark("2026-11-02"), a = rec({ marks: { rag: [old, old, mark("2026-11-05", { at: 7 })] } }), b = rec({ marks: { rag: [old, mark("2026-11-05", { at: 6, got: 1 }), mark("2026-11-05", { at: 9 })] } });
    expect(merge(a, b).marks.rag!.map((m) => m.at ?? 0)).toEqual([0, 0, 6, 7, 9]);
  });
  it("answers: equal ones with and without a time are counted right, also when only the new one is sent", () => {
    const old = mark("2026-11-02"), stored = rec({ marks: { rag: [old, mark("2026-11-02", { at: 5 })] } }), now = rec({ marks: { rag: [old, mark("2026-11-02", { at: 5 }), mark("2026-11-02", { at: 9 })] } });
    expect(merge(stored, since(now, 5)!).marks).toEqual(now.marks);
    // A tab with an older site drops the times, and that makes no new answer.
    expect(merge(now, rec({ marks: { rag: [old, old, old] } })).marks).toEqual(now.marks);
    // Another part of the world has the next day already.
    expect(merge(now, rec({ cleared: { at: 9, day: "2026-11-01" } })).marks.rag).toEqual([old]);
  });
  it("answers: over 200, the first one and the newest stay", () => {
    const many = (from: number) => rec({ marks: { rag: Array.from({ length: 150 }, (_, i) => mark("2026-11-05", { at: from + i })) } });
    const all = merge(many(1000), many(5000)).marks.rag!;
    expect([all.length, all[0]!.at, all[1]!.at, all.at(-1)!.at]).toEqual([200, 1000, 1101, 5149]);
    expect(clean({ v: 1, marks: { rag: [...many(1000).marks.rag!, ...many(5000).marks.rag!] } })!.marks.rag!.at(-1)!.at).toBe(5149);
  });
  it("the return day: from the newest return answer, or else the earlier one", () => {
    const known = rec({ due: { rag: { day: "2026-12-20", gap: 3 } }, marks: { rag: [mark("2026-11-02", { kind: "lesson", at: 1 }), mark("2026-11-08", { at: 5 })] } });
    const late = rec({ due: { rag: { day: "2026-11-12", gap: 0 } }, marks: { rag: [mark("2026-11-10", { kind: "lesson", at: 9 })] } });
    expect(merge(known, late).due.rag).toEqual({ day: "2026-12-20", gap: 3 });
    const missed = rec({ due: { rag: { day: "2026-11-10", gap: 0 } }, marks: { rag: [mark("2026-11-09", { at: 8, got: 1 })] } });
    expect(merge(known, missed).due.rag).toEqual({ day: "2026-11-10", gap: 0 });
    const early = rec({ due: { rag: { day: "2026-11-04", gap: 0 } }, marks: { rag: [mark("2026-11-02", { kind: "lesson", at: 1 })] } });
    expect(merge(early, late).due.rag).toEqual({ day: "2026-11-04", gap: 0 });
  });
  it("drills: the later day, and all days of both", () => {
    const all = merge(rec({ drills: { d: "2026-11-02" } }), rec({ drills: { d: "2026-11-09" }, drillDays: { d: ["2026-11-05", "2026-11-09"] } }));
    expect([all.drills, all.drillDays]).toEqual([{ d: "2026-11-09" }, { d: ["2026-11-02", "2026-11-05", "2026-11-09"] }]);
  });
  it("projects: the newer tick or its removal for each point, and a tick without times", () => {
    const a = rec({ projects: { p: [0, 1] }, times: { "project.p.0": 5, "project.p.1": 1, "project.p.2": 7 } }), b = rec({ projects: { p: [2, 3] }, times: { "project.p.1": 4, "project.p.2": 6 } });
    expect(merge(a, b).projects.p).toEqual([0, 3]);
  });
  it("links: the newer one, also when it is gone, and one without a time before none", () => {
    const a = rec({ links: { p: "https://a.example/1", q: "https://a.example/2", r: "https://a.example/3" }, times: { "link.p": 5, "link.q": 5 } }), b = rec({ links: { p: "https://a.example/4" }, times: { "link.p": 7, "link.q": 8 } });
    const all = merge(a, b);
    expect(all.links).toEqual({ p: "https://a.example/4", r: "https://a.example/3" });
    expect(merge(all, a).links).toEqual(all.links);
  });
  it("answers under way: the newer one as a whole, also when it is gone", () => {
    const a = rec({ drafts: { "l-rag": draft("old"), "c-rag": draft("mine") }, times: { "draft.l-rag": 1, "draft.c-rag": 2 } });
    const b = rec({ drafts: { "l-rag": draft("new", { stage: "cases" }) }, times: { "draft.l-rag": 3, "draft.c-rag": 4 } });
    const all = merge(a, b);
    expect([all.drafts, all.kept, all.times["draft.c-rag"]]).toEqual([{ "l-rag": draft("new", { stage: "cases" }) }, {}, 4]);
    // With equal times, what is there stays.
    expect(merge(a, { ...empty(), times: { "draft.l-rag": 1 } }).drafts["l-rag"]).toEqual(draft("old"));
  });
  it("texts of drills and builds: the newer one, with its start text", () => {
    const at = (text: string, on: string, t: number) => rec({ work: { "embed.build.done": { text, on } }, times: { "work.embed.build.done": t } });
    expect(merge(at("a", "x", 1), at("b", "y", 2)).work).toEqual({ "embed.build.done": { text: "b", on: "y" } });
  });
  it("kept texts: all of both, up to five, and a removed one stays removed", () => {
    const at = (...all: number[]) => rec({ kept: { "draft.l-rag": all.map((n) => ({ text: `t${n}`, at: n })) }, times: Object.fromEntries(all.map((n) => [`kept.draft.l-rag.${n}`, n + 1])) });
    expect(merge(at(3, 1), at(2)).kept["draft.l-rag"]!.map((k) => k.at)).toEqual([3, 2, 1]);
    expect(merge(at(6, 5, 4, 3), at(2, 1)).kept["draft.l-rag"]!.map((k) => k.at)).toEqual([6, 5, 4, 3, 2]);
    expect(merge(at(3), { ...empty(), times: { "kept.draft.l-rag.3": 9 } }).kept).toEqual({});
  });
  it("rounds: the newer place, all days, and the newer result of one day", () => {
    const a = rec({ rounds: { rag: { step: 5, picks: [1, 1], days: [{ day: "2026-11-02", got: 1, at: 4 }, { day: "2026-11-03", got: 3 }] } }, times: { "round.rag": 4 } });
    const b = rec({ rounds: { rag: { step: 0, picks: [], days: [{ day: "2026-11-02", got: 0, at: 6 }] } }, times: { "round.rag": 6 } });
    expect(merge(a, b).rounds.rag).toEqual({ step: 0, picks: [], days: [{ day: "2026-11-02", got: 0, at: 6 }, { day: "2026-11-03", got: 3 }] });
  });
  it("builds: passed before shown before nothing", () => {
    const at = (how: "passed" | "shown", t: number) => rec({ builds: { embed: { build: how } }, times: { "build.embed.build": t } });
    expect(merge(at("passed", 1), at("shown", 5)).builds).toEqual({ embed: { build: "passed" } });
    expect(merge(at("shown", 1), empty()).builds).toEqual({ embed: { build: "shown" } });
    // Only the solution was opened after the start over, whatever comes together first.
    const over = rec({ cleared: { at: 3, day: "2026-11-01" } }), all = mergeProgress(mergeProgress(at("passed", 1), at("shown", 5)), over);
    expect([all.builds, mergeProgress(at("passed", 1), mergeProgress(at("shown", 5), over))]).toEqual([{ embed: { build: "shown" } }, all]);
  });
  it("gaps: the longer list of right parts, all opened answers, and the newer text of each gap", () => {
    const k = "gaps.embed.build";
    const a = rec({ gaps: { embed: { build: gaps({ at: 1, typed: [["a", "b"], ["mine", ""]], right: [["a", "b"]], shown: [0] }) } }, times: { [k]: 3, [`${k}.0`]: 2, [`${k}.0.shown`]: 2, [`${k}.0.0`]: 2, [`${k}.0.1`]: 2, [`${k}.1.0`]: 3 } });
    const b = rec({ gaps: { embed: { build: gaps({ at: 0, typed: [["", ""], ["", "yours"]] }) } }, times: { [k]: 5, [`${k}.1.1`]: 5 } });
    expect(merge(a, b).gaps.embed!.build).toEqual(gaps({ at: 0, typed: [["a", "b"], ["mine", "yours"]], right: [["a", "b"]], shown: [0] }));
    // The same part twice: the newer answer. A text that the reader took out on purpose stays out.
    const c = rec({ gaps: { embed: { build: gaps({ typed: [["z", ""]], right: [["z", "b"]] }) } }, times: { [k]: 9, [`${k}.0`]: 8, [`${k}.0.0`]: 8, [`${k}.0.1`]: 9 } });
    expect(merge(a, c).gaps.embed!.build).toMatchObject({ right: [["z", "b"]], typed: [["z"], ["mine"]] });
  });
  it("times: the newer one of each entry", () => expect(merge(rec({ activeDays: ["2026-11-30"], times: { "day.2026-11-30": T - 5 } }), rec({ activeDays: ["2026-11-30"], times: { "day.2026-11-30": T } })).times).toEqual({ "day.2026-11-30": T }));
  it("times of days go after 60 days, but not when the day came with an import later", () => {
    const old = addDays(dayKey(), -90), was = new Date(`${old}T10:00:00Z`).getTime();
    const p = rec({ activeDays: [old], drills: { d: old }, drillDays: { d: [old] }, times: { [`day.${old}`]: was, [`drill.d.${old}`]: T - HOUR } });
    expect(merge(p, p).times).toEqual({ [`drill.d.${old}`]: T - HOUR });
    // The day itself still says that it can be news.
    expect(since(merge(p, p), was - 5 * 24 * HOUR)!.activeDays).toEqual([old]);
  });
  it("days without a time from yesterday do not go again and again", () => {
    const p = rec({ activeDays: [addDays(dayKey(), -1)], drafts: { "l-a": draft("a") }, times: { "draft.l-a": T } });
    expect([since(p, T), since(p, T - 1)!.activeDays]).toEqual([null, []]);
  });
  it("cleared: the later one", () => expect(merge(rec({ cleared: { at: 5, day: "2026-11-02" } }), rec({ cleared: { at: 9, day: "2026-11-03" } })).cleared).toEqual({ at: 9, day: "2026-11-03" }));
  it("cleared: the last one that took the texts is not forgotten, but for its undo", () => {
    const first = rec({ cleared: { at: 5, day: "2026-11-02", texts: 5 } }), second = rec({ cleared: { at: 9, day: "2026-11-03" } });
    expect(merge(first, second).cleared).toEqual({ at: 9, day: "2026-11-03", texts: 5 });
    // The same one from a page that does not know the mark.
    expect(merge(first, rec({ cleared: { at: 5, day: "2026-11-02" } })).cleared).toEqual(first.cleared);
    expect(merge(merge(first, second), rec({ undone: [5] })).cleared).toEqual({ at: 9, day: "2026-11-03" });
  });
});

describe("the text that lost, on the server", () => {
  const at = (text: string | null, t: number, more: Partial<Progress> = {}) => rec({ drafts: text === null ? {} : { "l-rag": draft(text) }, times: { "draft.l-rag": t }, ...more });
  const key = "draft.l-rag", kept = (a: Progress, b: Progress, base: Record<string, number>) => mergeProgress(a, b, base).kept[key];
  it("stays when the newer one did not grow from it", () => {
    expect(kept(at("one", 5), at("two", 8), { [key]: 3 })).toEqual([{ text: "one", at: 5 }]);
    expect(kept(at("one", 5), at("two", 8), {})).toEqual([{ text: "one", at: 5 }]);
    // The sender was offline, and its text is the older one.
    expect(kept(at("two", 8), at("one", 5), { [key]: 3 })).toEqual([{ text: "one", at: 5 }]);
  });
  it("goes when the sender knew it, or when the newer one holds it", () => {
    expect(kept(at("one", 5), at("two", 8), { [key]: 5 })).toBeUndefined();
    expect(kept(at("one", 5), at("one and two", 8), {})).toBeUndefined();
    expect(kept(at(" ", 5), at("two", 8), {})).toBeUndefined();
    expect(mergeProgress(at("one", 5), at("two", 8)).kept).toEqual({});
  });
  it("stays when another device removed its own text without having seen this one", () => {
    expect(kept(at("one", 5), at(null, 8), { [key]: 3 })).toEqual([{ text: "one", at: 5 }]);
    expect(kept(at("one", 5), at(null, 8), { [key]: 5 })).toBeUndefined();
    expect(kept(at("one", 5), at(null, 8, { marks: { rag: [mark("2026-12-01", { text: "one", at: 8 })] } }), {})).toBeUndefined();
  });
  it("comes only once when a request is repeated, and stays away after the reader removed it", () => {
    const sent = at("two", 8), first = mergeProgress(at("one", 5), sent, {});
    expect(mergeProgress(first, sent, {})).toEqual(first);
    const { [`${key}`]: _, ...rest } = first.kept, removed = { ...first, kept: rest, times: { ...first.times, [`kept.${key}.5`]: 20 } };
    expect(mergeProgress(mergeProgress(first, removed), sent, {}).kept).toEqual({});
  });
  it("is no place in a list of jobs", () => {
    const jobs = (text: string, t: number) => rec({ work: { jobs: { text } }, times: { "work.jobs": t } });
    expect(mergeProgress(jobs("2:01", 5), jobs("0:", 8), {}).kept).toEqual({});
  });
});

describe("after “Start over”", () => {
  const cleared = { at: T, day: dayKey(new Date(T)) }, today = cleared.day;
  it("nothing old comes back from another device, and its new work stays", () => {
    const old = rec({
      started: "2026-11-02", activeDays: ["2026-11-02", today], planDays: [2], plans: [{ until: "2026-11-09", days: [1] }],
      lessons: { rag: { step: "x", done: "2026-11-02" }, new: { step: "", done: today } }, marks: { rag: [mark(today, { at: T - 5 }), mark(today, { at: T + 9, got: 2 })], gone: [mark("2026-11-02", { at: 9 })] },
      due: { rag: { day: addDays(today, 1), gap: 0 }, gone: { day: "2026-12-09", gap: 2 } }, drills: { a: "2026-11-02", b: today }, drillDays: { a: ["2026-11-02"], b: ["2026-11-02", today] },
      drafts: { "l-a": draft("old"), "l-b": draft("new") }, work: { a: { text: "old" }, b: { text: "new" } }, kept: { "draft.l-b": [{ text: "old", at: 5 }] },
      times: { [`day.${today}`]: T + 9, "plan.2026-11-09": 5, "lesson.rag": T + 3, "done.rag.2026-11-02": 5, "lesson.new": T + 5, [`done.new.${today}`]: T + 5, [`drill.b.${today}`]: T + 6, "draft.l-a": 5, "draft.l-b": T + 1, "work.a": 5, "work.b": T + 1, "kept.draft.l-b.5": T + 1 },
    });
    const all = merge(old, rec({ cleared }));
    expect(all).toEqual({
      ...rec({ cleared }), started: today, activeDays: [today], lessons: { rag: { step: "x", done: null }, new: { step: "", done: today } }, marks: { rag: [mark(today, { at: T + 9, got: 2 })] }, due: { rag: { day: addDays(today, 1), gap: 0 } },
      drills: { b: today }, drillDays: { b: [today] }, drafts: { "l-b": draft("new") }, work: { b: { text: "new" } },
      times: { [`day.${today}`]: T + 9, "lesson.rag": T + 3, "lesson.new": T + 5, [`done.new.${today}`]: T + 5, [`drill.b.${today}`]: T + 6, "draft.l-b": T + 1, "work.b": T + 1 },
    });
    expect(fewer(old, all)).toBe(false);
  });
  it("works for data without times, by the day", () => {
    const later = addDays(today, 3), p = clean({ ...OLD, activeDays: [...OLD.activeDays, today, later], marks: { rag: [...OLD.marks.rag, mark(later)] }, due: { rag: { day: "2026-12-09", gap: 1 } }, drills: { a: later }, drillDays: { a: ["2026-11-05", later] }, rounds: { rag: { step: 3, picks: [1], days: [{ day: "2026-11-05", got: 2 }, { day: later, got: 1 }] } } })!;
    expect(merge(p, rec({ cleared }))).toEqual({ ...rec({ cleared }), started: later, activeDays: [later], marks: { rag: [mark(later)] }, due: { rag: { day: "2026-12-09", gap: 1 } }, drills: { a: later }, drillDays: { a: [later] }, rounds: { rag: { step: 0, picks: [], days: [{ day: later, got: 1 }] } } });
  });
  it("an import replaces the other device too, and keeps two equal answers", () => {
    replaceAll(rec({ lessons: { gone: { step: "", done: "2026-11-02" } }, times: { "lesson.gone": T - 9 } }));
    const before = get();
    importAll(clean(OLD)!);
    const all = merge(before, get());
    expect(all.marks.rag!.map(({ at: _, ...m }) => m)).toEqual(OLD.marks.rag);
    const { marks: _, times: _t, cleared: _c, ...rest } = all, { marks: _m, ...old } = OLD;
    expect(rest).toEqual({ ...old, undone: [], lessons: { ...old.lessons, embed: { ...old.lessons.embed, n: 2 } }, plans: [{ until: "2026-11-02", days: [1, 4, 6] }, ...old.plans], projects: { "help-centre": [0, 2] }, drillDays: { ...old.drillDays, old: ["2026-11-05"] }, rounds: { rag: { ...old.rounds.rag, days: [{ day: "2026-11-05", got: 2, at: expect.any(Number) }] } }, work: {}, kept: {} });
    // Everything of it is newer than the last sync, so all of it goes to the account.
    expect(mergeProgress(before, since(get(), latest(before))!)).toEqual(all);
  });
});

describe("a clear that was undone", () => {
  const before = rec({ started: "2026-11-02", activeDays: ["2026-11-02"], drafts: { "l-a": draft("old") }, lessons: { rag: { step: "", done: "2026-11-02" } }, times: { "draft.l-a": 5, "lesson.rag": 5, "done.rag.2026-11-02": 5 }, cleared: { at: 3, day: "2026-11-01" } });
  const work = () => { replaceAll(rec({ ...mergeProgress(before, over) })); change(() => store.saveDraft("l-new", draft("in between"))); return get(); };
  let over: Progress;
  beforeEach(() => { replaceAll(before); startOver(); over = get(); });
  it("gives everything back in another tab, with what that tab did in between", () => {
    const other = work();
    expect(other.drafts).toEqual({ "l-new": draft("in between") });
    replaceAll(over);
    undoClear(before);
    expect({ ...get(), undone: undefined }).toEqual({ ...before, undone: undefined });
    const all = merge(get(), other);
    expect(all).toMatchObject({ drafts: { "l-a": draft("old"), "l-new": draft("in between") }, lessons: before.lessons, cleared: before.cleared, undone: [over.cleared!.at] });
    // The other order: the tab hears of the undo first, and of the clear later.
    expect(merge(merge(before, get()), other)).toEqual(all);
    expect(merge(all, over)).toEqual(all);
  });
  it("lets an earlier real clear stay valid", () => {
    replaceAll(over);
    undoClear(before);
    const stale = rec({ drafts: { "l-z": draft("from before the first clear") }, times: { "draft.l-z": 2 } });
    expect(merge(get(), stale).drafts).toEqual(before.drafts);
  });
  it("takes an import out of another tab again", () => {
    replaceAll(before);
    importAll(clean(OLD)!);
    replaceAll(mergeProgress(before, get()));
    change(() => store.saveDraft("l-new", draft("in between")));
    const other = get();
    undoClear(before);
    expect(merge(get(), other)).toMatchObject({ lessons: before.lessons, marks: {}, projects: {}, activeDays: ["2026-11-02"], drafts: { "l-a": draft("old"), "l-new": draft("in between") } });
  });
});

describe("a record that is not in our form", () => {
  const D = "2026-11-02", C = "constructor";
  const BODIES: Record<string, unknown>[] = [
    { gaps: { [C]: { prototype: gaps({ at: 7, alone: true }) } }, times: { "gaps.constructor.prototype": 5 } },
    { gaps: { ok: { [C]: gaps({ at: 7 }) } } }, { builds: { [C]: { entries: "passed" } } }, { builds: { ok: { [C]: "passed" } } },
    { lessons: { [C]: { step: "a", done: D } }, times: { "lesson.constructor": 5, "done.constructor.2026-11-02": 5, "lesson.constructor.2.0.a": 9 } }, { marks: { [C]: [mark(D), mark(D, { at: 5, kind: "lesson" })] } },
    { projects: { [C]: [1] } }, { links: { [C]: "https://a.example/" }, times: { "link.constructor": 5 } }, { drills: { [C]: D } }, { drillDays: { [C]: [D] } }, { rounds: { [C]: { step: 1, picks: [], days: [{ day: D, got: 1 }] } } }, { drafts: { [C]: draft("x") } },
    { work: { [C]: { text: "x" }, "a.constructor": { text: "y" } } }, { kept: { [C]: [{ text: "x", at: 5 }], "work.constructor": [{ text: "x", at: 5 }] } }, { due: { [C]: { day: D, gap: 1 } } },
    { times: { "draft.constructor": 5, "work.constructor": 5, "gaps.constructor.name": 5, "project.constructor.1": 5, "build.constructor.entries.shown": 5, "round.constructor": 5, "kept.constructor.5": 5 } },
  ];
  const other = (body: object) => JSON.parse(JSON.stringify({ ...empty(), ...body })) as Progress;
  const shape = () => [Object.prototype, Object, Array.prototype, Function.prototype].map((x) => Reflect.ownKeys(x).map((k) => [k, Object.getOwnPropertyDescriptor(x, k)?.value as unknown]));
  let before: unknown[][];
  beforeEach(() => { before = shape(); });
  const untouched = () => { const now = shape(); expect(now.every((all, i) => all.length === before[i]!.length && all.every(([k, v], n) => k === (before[i]![n] as unknown[])[0] && v === (before[i]![n] as unknown[])[1]))).toBe(true); };

  it.each(BODIES.map((b, i) => [i + 1, b] as const))("has no name that every object has: %i", (_, body) => {
    const old = rec({ drafts: { "l-a": draft("a") }, times: { "draft.l-a": 5 } });
    expect(JSON.stringify(clean(other(body)))).not.toMatch(/constructor/);
    for (const p of [clean(other(body))!, other(body)]) for (const all of [mergeProgress(old, p, {}), mergeProgress(p, old), mergeProgress(p, p), since(p, 0), since(p, 1)]) {
      untouched();
      expect(JSON.stringify(all)).not.toMatch(/constructor/);
    }
    replaceAll(other(body));
    importAll(clean(other(body)) ?? empty());
    untouched();
  });
  it("changes nothing outside of itself in a merge", async () => {
    vi.resetModules();
    vi.doMock("./progress-data", async (real) => ({ ...(await real<typeof import("./progress-data")>()), clean: (p: Progress) => JSON.parse(JSON.stringify(p)) as Progress }));
    const bare = await import("./merge-progress");
    vi.doUnmock("./progress-data");
    for (const body of BODIES) for (const [a, b] of [[empty(), other(body)], [other(body), other(body)]] as const) { bare.mergeProgress(a, b, {}); bare.since(b, 0); untouched(); }
    expect(Object.hasOwn(bare.mergeProgress(empty(), other(BODIES[2]!)).builds, C)).toBe(true);
  });
  it("is merged in time when it is full", () => {
    const names = (n: number, start = "k") => Array.from({ length: n }, (_, i) => `${start}${i}`), all = <X,>(keys: string[], v: (k: string, i: number) => X) => Object.fromEntries(keys.map((k, i) => [k, v(k, i)]));
    const days = Array.from({ length: 400 }, (_, i) => addDays(D, i - 400)), ids = names(500), q = names(500, "l-k");
    const full = (x: string, t: number) => clean({
      ...empty(), drillDays: all(ids, () => days), drafts: all(q, (k) => draft(x + k)), work: all(ids, (k) => ({ text: x + k })), marks: all(ids, () => Array.from({ length: 200 }, (_, i) => mark(D, { at: t + i, text: x }))),
      kept: all(ids.map((k) => `work.${k}`), (k) => [1, 2, 3, 4, 5].map((at) => ({ text: x + k + at, at }))), times: { ...all(q.map((k) => `draft.${k}`), () => t), ...all(ids.map((k) => `work.${k}`), () => t), ...all(names(15_000, "lesson.x.1.0.s"), (_, i) => i + 1) },
    })!;
    const a = full("a", 1000), b = full("b", 9000), began = performance.now(), merged = mergeProgress(a, b, {}), took = performance.now() - began;
    expect(Object.keys(merged.kept).length).toBe(500);
    // Far more than it needs, because other work can run on the computer.
    expect(took).toBeLessThan(10_000);
  }, 60_000);
  it("is merged in time with long texts", () => {
    const full = (text: string, t: number) => clean({ ...empty(), work: Object.fromEntries(Array.from({ length: 500 }, (_, i) => [`k${i}`, { text }])), times: Object.fromEntries(Array.from({ length: 500 }, (_, i) => [`work.k${i}`, t])) })!;
    const a = full(`${"a".repeat(5000)}b${"a".repeat(4999)}`, 1000), b = full("a".repeat(20_000), 9000), began = performance.now();
    expect(Object.keys(mergeProgress(a, b, {}).kept).length).toBe(500);
    expect(performance.now() - began).toBeLessThan(5000);
  }, 60_000);
  it("finds a part of a text as includes() does", () => {
    const dice = random(7), some = (most: number) => Array.from({ length: 1 + dice.int(most) }, () => dice.one(["a", "b", " "])).join("");
    for (let i = 0; i < 3000; i++) {
      const old = some(6), now = some(14), p = (text: string, t: number) => rec({ work: { x: { text } }, times: { "work.x": t } });
      expect(Boolean(mergeProgress(p(old, 5), p(now, 9), {}).kept["work.x"]), `${old}|${now}`).toBe(old.trim() !== "" && !now.includes(old));
    }
  });
});

/** The same numbers for the same seed. */
function random(seed: number) {
  let s = seed;
  const next = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return { int: (n: number) => Math.floor(next() * n), one: <X,>(all: readonly X[]) => all[Math.floor(next() * all.length)]!, chance: (p: number) => next() < p };
}
type Dice = ReturnType<typeof random>;
const LESSONS = ["rag", "embed"];
let texts = 0;
/** One thing that a reader does, through the real store. */
function act(d: Dice) {
  const l = d.one(LESSONS), p = get(), q = l;
  const typed = () => `text ${texts++}`;
  const all = [
    () => { const n = p.lessons[l]?.done ? 1 + d.int(6) : Math.min(6, (p.lessons[l]?.n ?? 0) + 1 + d.int(2)); store.saveStep(l, STEPS[n - 1]!, d.int(3)); },
    () => store.saveDraft(`l-${q}`, draft(typed(), { stage: d.one(["write", "cases"] as const) })),
    () => store.dropDraft(`l-${q}`),
    () => store.finishLesson(l, q, { got: d.int(4), text: d.chance(0.5) ? "" : typed() }, 3),
    () => store.finishCheck(q, d.int(4), 3, typed()),
    () => store.saveRound(l, { step: d.int(2), picks: [] }),
    () => store.finishRound(l, [0, 1, d.int(3)], d.int(4)),
    () => store.saveBuild(l, "build", d.one(["passed", "shown"] as const)),
    () => { const g = p.gaps[l]?.build ?? gaps({}), i = d.int(3); store.saveGaps(l, "build", { ...g, at: i, typed: [0, 1, 2].map((n) => (n === i ? [d.chance(0.2) ? "" : typed(), g.typed[n]?.[1] ?? ""] : (g.typed[n] ?? []))) }); },
    () => { const g = p.gaps[l]?.build ?? gaps({}); if (g.right.length < 3) store.saveGaps(l, "build", { ...g, right: [...g.right, [typed()]], shown: d.chance(0.3) ? [...g.shown, g.right.length] : g.shown }); },
    () => store.finishDrill(d.one(["one", "two"])),
    () => store.toggleProject("help", d.int(3)),
    () => saveLink("help", d.chance(0.3) ? null : `https://a.example/${d.int(50)}`),
    () => store.setPlanDays([d.int(7), d.int(7)]),
    () => store.practised(),
    () => { const { [l]: _, ...rest } = p.work; return d.chance(0.2) ? rest : { ...rest, [l]: { text: typed() } }; },
  ];
  change(d.one(all));
}
/** Some work on one device, which starts at `from`. */
function live(p: Progress, d: Dice, from: number, over = 0, steps = 1 + d.int(10)) {
  replaceAll(p);
  let now = from;
  // Some devices only start over, so that the work of the others meets it.
  if (over && d.chance(over * 4)) { vi.setSystemTime(now += d.int(30 * HOUR)); startOver(d.chance(0.5)); steps = d.int(3); }
  for (let i = 0; i < steps; i++) {
    now += 1 + d.int(d.chance(0.3) ? 40 * HOUR : 60_000);
    vi.setSystemTime(now);
    if (d.chance(over)) startOver(d.chance(0.5));
    else act(d);
  }
  return get();
}
const RUNS = Number(process.env.RUNS ?? 300);
const runs = (n: number, f: (d: Dice, seed: number) => void) => { for (let seed = 1; seed <= n; seed++) { texts = 0; f(random(seed), seed); } };

describe("random histories", () => {
  const start = (d: Dice) => (d.chance(0.4) ? clean(OLD)! : live(empty(), d, T - 90 * HOUR));
  it("merge to the same in both orders, twice and in any grouping, and nothing gets less", () => runs(RUNS, (d, seed) => {
    const from = start(d), [a, b, c] = [0, 1, 2].map(() => live(from, d, T + d.int(50 * HOUR), 0.06)) as [Progress, Progress, Progress];
    vi.setSystemTime(T + 1000 * HOUR);
    const copies = JSON.stringify([a, b, c]), ab = mergeProgress(a, b), all = mergeProgress(ab, c), say = `seed ${seed}`;
    expect(mergeProgress(b, a), say).toEqual(ab);
    expect(JSON.stringify(mergeProgress(ab, b)), say).toBe(JSON.stringify(ab));
    expect(mergeProgress(ab, ab), say).toEqual(ab);
    expect(mergeProgress(a, mergeProgress(b, c)), say).toEqual(all);
    expect(mergeProgress(mergeProgress(a, c), b), say).toEqual(all);
    expect([fewer(a, ab), fewer(b, ab), fewer(ab, all)], say).toEqual([false, false, false]);
    expect(clean(JSON.parse(JSON.stringify(all))), say).toEqual(all);
    expect(JSON.stringify([a, b, c]), say).toBe(copies);
  }));
  it("send only what is new, and the account is then the same as with everything", () => runs(RUNS, (d, seed) => {
    const from = start(d), other = live(from, d, T, 0.05), known = live(from, d, T, 0.05), t = latest(known);
    const stored = mergeProgress(other, known), now = live(known, d, T + 100 * HOUR, 0.05);
    vi.setSystemTime(T + 1000 * HOUR);
    const news = since(now, t);
    expect(mergeProgress(stored, news ?? empty()), `seed ${seed}`).toEqual(mergeProgress(stored, now));
    if (latest(now)) expect(since(now, latest(now)), `seed ${seed}`).toBeNull();
    expect(mergeProgress(stored, since(now, 0)!), `seed ${seed}`).toEqual(mergeProgress(stored, now));
  }));
  it("lose no written text", () => runs(RUNS, (d, seed) => {
    const KEY = "draft.l-x";
    let server = empty();
    const devices = [0, 1, 2].map(() => ({ p: empty(), base: {} as Record<string, number>, synced: 0 }));
    /** Texts that nobody replaced or removed while they were on the screen. */
    const open = new Set<string>();
    let now = T;
    for (let i = 0; i < 14; i++) {
      const x = d.one(devices);
      now += 1 + d.int(HOUR);
      vi.setSystemTime(now);
      replaceAll(x.p);
      const seen = get().drafts["l-x"]?.text;
      if (d.chance(0.55)) {
        if (seen) open.delete(seen);
        if (d.chance(0.2)) change(() => store.dropDraft("l-x"));
        else { const t = `answer ${seed} ${i}.`; change(() => store.saveDraft("l-x", draft(t))); open.add(t); }
        x.p = get();
        continue;
      }
      const news = since(x.p, x.synced);
      if (news) server = mergeProgress(server, news, x.base);
      // Sometimes the answer gets lost, and the same request goes again later.
      if (d.chance(0.2)) continue;
      x.synced = latest(x.p);
      x.p = mergeProgress(x.p, server);
      x.base = server.times[KEY] ? { [KEY]: server.times[KEY] } : {};
    }
    for (const x of devices) { const news = since(x.p, x.synced); if (news) server = mergeProgress(server, news, x.base); }
    const have = [server.drafts["l-x"]?.text, ...(server.kept[KEY] ?? []).map((k) => k.text)];
    if ((server.kept[KEY]?.length ?? 0) < 5) for (const t of open) expect(have, `seed ${seed}`).toContain(t);
  }));
});
