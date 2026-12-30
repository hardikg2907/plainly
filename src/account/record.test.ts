// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { saveLink } from "@/build/links";
import * as core from "@/lib/store";
import { changesOf, isEqual, toCore, toRecord } from "./changes";
import { dropKept, takeKept } from "./kept";
import { latest, mergeProgress } from "./merge-progress";
import { clean, empty, type Draft, type Progress } from "./progress-data";
import * as record from "./record";

vi.mock("@/lib/login", () => ({ LOGIN: true }));
vi.mock("@/content/outline", () => ({ LESSON_LIST: [], CHAPTER_LIST: [], DRILL_LIST: [], PROJECT_LIST: [], HIDDEN_LESSONS: [], HIDDEN_DRILLS: [], lessonLine: (id: string) => ({ id, question: "q", steps: ["page", "map", "end"].map((s) => ({ id: s })) }) }));

const TODAY = "2026-12-24", NOW = new Date(2026, 11, 24, 21).getTime();
const rec = (over: Partial<Progress>): Progress => ({ ...empty(), ...over });
const draft = (text: string): Draft => ({ day: TODAY, stage: "write", text, set: 0, picks: [], at: 0 });
beforeEach(() => { vi.useFakeTimers({ toFake: ["Date"] }); vi.setSystemTime(NOW); record.unfollow(); localStorage.clear(); core.replaceAll(core.empty()); return () => { vi.useRealTimers(); }; });

describe("the site and the record read the same", () => {
  it("fields", () => {
    const { times: _, cleared: _c, undone: _u, work: _w, kept: _k, ...rest } = empty();
    expect(rest).toEqual(core.empty());
  });
  /** Values at each limit, just over it and far over it, and of the wrong kind. */
  const NUMBERS = [-1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 19, 20, 21, 40, 41, 99, 100, 101, 1e6, 1.5, "1", null];
  const DAYS = [TODAY, "2026-1-1", "", 5, null], day = (i: number) => new Date(Date.UTC(2000, 0, 1 + i)).toISOString().slice(0, 10);
  const TEXTS = ["", "a", "x".repeat(3999), "x".repeat(4000), "x".repeat(4001), "y".repeat(30_000), "two\nlines", 5, null];
  const ids = <T,>(values: readonly T[], n = values.length) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`k-${i}`, values[i % values.length]]));
  const list = <T,>(n: number, f: (i: number) => T) => Array.from({ length: n }, (_, i) => f(i));
  const pairs = <A, B, C>(a: readonly A[], b: readonly B[], f: (a: A, b: B) => C) => a.flatMap((x) => b.map((y) => f(x, y)));
  const mark = { day: TODAY, got: 1, of: 3, kind: "lesson", text: "a", cases: true }, gap = { at: 0, typed: [["a"]], right: [["a"], ["b"]], shown: [0] };
  const CASES: Record<string, unknown[]> = {
    v: [0, 1, 2, "1"],
    started: DAYS, planDays: [NUMBERS, [6, 5, 5, 1], list(20, (i) => i % 7), "x"], activeDays: [DAYS, list(5000, day), list(5000, (i) => day(5000 - i))],
    plans: [list(600, (i) => ({ until: day(600 - i), days: [i % 9] })), DAYS.map((until) => ({ until, days: NUMBERS })), [null, 5]],
    lessons: [ids(pairs(["", "map", "end", "x".repeat(100), 5], DAYS, (step, done) => ({ step, done }))), ids(NUMBERS.map((beat) => ({ step: "map", done: null, beat }))), ids([{ step: "map", done: null }], 700), { "Not a name": { step: "", done: null }, ["n".repeat(40)]: { step: "", done: null }, ["n".repeat(41)]: { step: "", done: null } }, [1]],
    marks: [{ q: pairs(NUMBERS, NUMBERS, (got, of) => ({ ...mark, got, of })).slice(0, 200) }, { q: pairs(NUMBERS, [3, 10], (got, of) => ({ ...mark, got, of })) }, { q: [...DAYS.map((d) => ({ ...mark, day: d })), ...["lesson", "cold", "x"].map((kind) => ({ ...mark, kind })), ...TEXTS.map((text) => ({ ...mark, text })), ...[true, false, 1].map((cases) => ({ ...mark, cases }))] }, ids([[mark]], 700)],
    due: [ids(NUMBERS.map((g) => ({ day: TODAY, gap: g }))), ids(DAYS.map((d) => ({ day: d, gap: 0 }))), ids([{ day: TODAY, gap: 0 }], 700)],
    drills: [ids(DAYS), ids([TODAY], 700)], drillDays: [ids([DAYS, list(500, day)]), ids([[TODAY]], 700)], projects: [ids([NUMBERS, list(150, (i) => i % 100)]), ids([[1]], 700)],
    links: [ids(["https://a.example/b?c=d#e", "http://a.example", "//a.example", "javascript:alert(1)", "https://", "https://a", "https://a b.example", "https://\u00e4.example", " https://a.example", "https://a.example\n", "https://me@a.example", "https://me:pw@a.example", `https://a.example/${"x".repeat(482)}`, `https://a.example/${"x".repeat(483)}`, "", 5, null, {}]), ids(["https://a.example/"], 700)],
    drafts: [ids(TEXTS.map((text) => ({ ...draft(""), text }))), ids(["write", "compare", "cases", "done", "x"].map((stage) => ({ ...draft("a"), stage }))), ids(NUMBERS.map((n) => ({ ...draft("a"), set: n, at: n, picks: [1, 2] }))), ids([{ ...draft("a"), picks: NUMBERS, said: NUMBERS }, { ...draft("a"), picks: [9, 9, 9, 9], said: list(30, (i) => i % 20) }, { ...draft("a"), picks: [10, 1, 2, 3], said: [] }]), ids([draft("a")], 700)],
    rounds: [ids(pairs(NUMBERS, [[], [0], [0, 1], [0, 1, 2], [2, 2, 2, 2], NUMBERS], (step, picks) => ({ step, picks, days: [] }))), ids([{ step: 0, picks: [], days: NUMBERS.map((got, i) => ({ day: day(i), got })) }, { step: 0, picks: [], days: list(500, (i) => ({ day: day(500 - i), got: 1 })) }, { step: 0, picks: [], days: [1, 2].map((got) => ({ day: TODAY, got })) }]), ids([{ step: 0, picks: [], days: [] }], 700)],
    builds: [{ a: ids(["passed", "shown", "x", 1]) }, { a: ids(["passed"], 700) }, ids([{ b: "passed" }], 700)],
    gaps: [{ a: ids(NUMBERS.map((at) => ({ ...gap, at }))) }, { a: ids([{ ...gap, typed: [TEXTS, null, ...list(12, () => ["a"])], right: list(12, () => list(12, () => "r")), shown: NUMBERS }, { ...gap, alone: true }, { ...gap, alone: 1 }, 5]) }, ids([{ b: gap }], 700), { a: ids([gap], 700) }],
  };
  it.each(Object.keys(core.empty()))("limits and rules: %s", (field) => {
    expect(CASES[field]?.length, "Say here what the site accepts for this field.").toBeGreaterThan(0);
    for (const value of CASES[field]!) {
      const x = { ...core.empty(), [field]: value }, kept = clean(x);
      expect(kept && core.clean(JSON.parse(JSON.stringify(kept)))).toEqual(core.clean(x));
    }
  });
  it("as many answers, and the record keeps the first and the newest ones", () => {
    const x = { ...core.empty(), marks: { q: list(300, (i) => ({ ...mark, text: `${i}` })) } }, all = clean(x)!.marks.q!;
    expect([all.length, all[0]!.text, all.at(-1)!.text]).toEqual([core.clean(x)!.marks.q!.length, "0", "299"]);
  });
});

describe("the time of a change", () => {
  let now: Progress;
  beforeEach(() => { now = empty(); });
  /** Does this in the site, and gives back the keys of the record that got a new time. */
  function keys(f: () => void) {
    const from = { ...core.get(), work: {} }, was = now.times;
    f();
    const changes = changesOf(now, from, { ...core.get(), work: {} }, { at: Math.max(Date.now(), latest(now) + 1), own: true });
    if (changes) now = mergeProgress(now, changes);
    expect(isEqual({ ...toCore(now), work: {} }, { ...core.get(), work: {} })).toBe(true);
    return Object.entries(now.times).filter(([k, t]) => was[k] !== t).map(([k]) => k).sort();
  }
  it("belongs to what each action changed, and the answers have their own", () => {
    expect(keys(() => core.saveStep("rag", "map"))).toEqual(["lesson.rag"]);
    expect(keys(() => core.finishLesson("rag", "q", { got: 3, text: "" }, 3))).toEqual([`day.${TODAY}`, `done.rag.${TODAY}`, "lesson.rag"]);
    expect(now.marks.q![0]!.at).toBe(now.times["lesson.rag"]);
    expect(keys(() => core.saveDraft("l-q", draft("a")))).toEqual(["draft.l-q"]);
    expect(keys(() => core.dropDraft("l-q"))).toEqual(["draft.l-q"]);
    expect(keys(() => core.finishRound("rag", [0, 0, 0], 2))).toEqual([`day.${TODAY}`, "round.rag"]);
    expect(now.rounds.rag!.days[0]!.at).toBe(now.times["round.rag"]);
    expect(keys(() => core.saveBuild("rag", "build", "shown"))).toEqual(["build.rag.build"]);
    expect(keys(() => core.finishDrill("d"))).toEqual([`day.${TODAY}`, `drill.d.${TODAY}`]);
    expect(keys(() => core.toggleProject("p", 1))).toEqual([`day.${TODAY}`, "project.p.1"]);
    expect(keys(() => core.toggleProject("p", 1))).toEqual([`day.${TODAY}`, "project.p.1"]);
    expect(keys(() => saveLink("p", "https://a.example/"))).toEqual(["link.p"]);
    expect(keys(() => saveLink("p", null))).toEqual(["link.p"]);
    expect(keys(() => core.setPlanDays([2]))).toEqual([`plan.${TODAY}`]);
    const gaps = { at: 0, typed: [["a", "b"]], right: [], shown: [] };
    expect(keys(() => core.saveGaps("rag", "build", gaps))).toEqual(["gaps.rag.build", "gaps.rag.build.0.0", "gaps.rag.build.0.1"]);
    expect(keys(() => core.saveGaps("rag", "build", { ...gaps, typed: [["a", "c"]] }))).toEqual(["gaps.rag.build.0.1"]);
    expect(keys(() => core.practised())).toEqual([`day.${TODAY}`]);
    vi.setSystemTime(NOW + 3 * 86_400_000);
    expect(keys(() => core.finishCheck("q", 3, 3, ""))).toEqual(["day.2026-12-27"]);
    expect(now.marks.q![1]!.at).toBe(now.times["day.2026-12-27"]);
  });
  it("a step of a lesson that changed still counts as further than the old one", () => {
    now = rec({ lessons: { rag: { step: "gone", done: null, beat: 2, n: 9 } }, times: { "lesson.rag": 5 } });
    core.replaceAll(toCore(now));
    keys(() => core.saveStep("rag", "map"));
    expect(now.lessons.rag).toEqual({ step: "map", done: null, n: 10 });
    keys(() => core.finishLesson("rag", "q", { got: 3, text: "" }, 3));
    keys(() => core.saveStep("rag", "page"));
    expect(now.lessons.rag).toEqual({ step: "page", done: TODAY });
  });
  it("is unknown for what the site had before", () => {
    core.finishLesson("rag", "q", { got: 3, text: "" }, 3);
    const p = toRecord({ ...core.get(), work: { d: { text: "mine" } } });
    expect([p.times, p.marks.q![0]!.at, p.work]).toEqual([{}, undefined, { d: { text: "mine" } }]);
  });
});

describe("a text from another device", () => {
  const key = "draft.l-q";
  const open = () => { record.follow(empty()); record.put(rec({ drafts: { "l-q": { ...draft("here"), stage: "cases" } }, kept: { [key]: [{ text: "there", at: 7 }, { text: "older", at: 5 }] }, times: { [key]: 9, [`kept.${key}.7`]: 9, [`kept.${key}.5`]: 9 } })); };
  it("changes places with the text in the box", () => {
    open();
    takeKept(key, 7);
    expect(core.get().drafts["l-q"]).toEqual({ ...draft("there"), stage: "cases" });
    expect(record.view().kept).toEqual({ [key]: [{ text: "here", at: NOW }, { text: "older", at: 5 }] });
    takeKept("work.none", 7);
    record.replace(rec({ kept: { "work.a.b.done": [{ text: "code", at: 7, on: "start" }], "draft.c-q": [{ text: "words", at: 7 }] } }));
    takeKept("work.a.b.done", 7);
    takeKept("draft.c-q", 7);
    expect(core.get().drafts["c-q"]).toMatchObject({ text: "words", set: 1 });
    // The site finds it where it saves such a text itself.
    expect(localStorage.getItem("plainly.draft.a.b.done")).toBe(JSON.stringify(["start", "code"]));
    expect(record.view().kept).toEqual({});
  });
  it("stays away after the reader removed it", () => {
    open();
    const before = record.view();
    dropKept(key, 7);
    expect(record.view().kept[key]).toEqual([{ text: "older", at: 5 }]);
    expect(mergeProgress(before, record.view()).kept[key]).toEqual([{ text: "older", at: 5 }]);
    dropKept(key, 5);
    expect(record.view().kept).toEqual({});
  });
});
