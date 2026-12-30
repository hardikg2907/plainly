import { beforeEach, describe, expect, it, vi } from "vitest";
import { QUESTIONS } from "../content/questions";
import { LESSONS } from "../content/lessons";
import { WORDS } from "../content/words";
import { DRILLS } from "../content/drills";
import { PROJECTS } from "../content/projects";
import { CHECKS } from "../content/all-checks";
import { answered, data, placeOf, rank, recall } from "./search";
import { runs } from "./streak";
import * as store from "./store";

describe("search results that the lessons state", () => {
  it("keyword search finds every code, and meaning search does not", () => {
    expect(recall("keyword", "code")).toEqual({ hits: 24, n: 24 });
    expect(recall("meaning", "code").hits).toBeLessThan(20);
  });
  it("joining finds more codes and fewer plain questions", () => {
    expect(recall("position", "code").hits).toBe(24);
    expect(recall("position", "plain").hits).toBeLessThan(recall("meaning", "plain").hits);
  });
  it("tiny pieces lose answers", () => expect(answered("tiny").hits).toBeLessThan(answered("section").hits - 4));
  it("the parcel question goes wrong with added scores", () => {
    expect(rank("meaning", 0)[0]!.page).toBe("lost-deliveries");
    expect(rank("sum", 0)[0]!.page).toBe("parcel-size");
    expect(data.pages.find((p) => p.id === "lost-deliveries")!.body.toLowerCase()).not.toContain("parcel");
  });
  it("the E-339 example is missing from the top three", () => expect(placeOf("meaning", 17)).toBeGreaterThan(3));
});

describe("content", () => {
  const ids = new Set(WORDS.map((w) => w.id));
  // A page shows a word before its meaning is there, so a wrong id would be a button that says nothing.
  const all = JSON.stringify([LESSONS, DRILLS, QUESTIONS, PROJECTS, CHECKS, Object.values(import.meta.glob("../content/follow/*.ts", { eager: true, import: "round" }))]);
  it("every linked word exists", () => { for (const m of all.matchAll(/\[\[([a-z0-9-]+)(?:\|[^\]]+)?\]\]/g)) expect(ids, m[1]).toContain(m[1]); });
  it("every lesson has a real question and valid answers", () => {
    for (const l of LESSONS) {
      expect(QUESTIONS.some((q) => q.id === l.question), l.id).toBe(true);
      for (const s of l.steps) if (s.kind === "choice") expect(s.options[s.ok], `${l.id}: ${s.ask}`).toBeTruthy();
    }
  });
  it("every word is explained in the lesson where it first appears, or earlier", () => { for (const w of WORDS) expect(all.includes(`[[${w.id}`), w.id).toBe(true); });
});

describe("progress", () => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 24, 21)); store.replaceAll({ ...store.empty(), started: "2026-12-24" }); });
  it("a lesson answer never counts, and a cold answer on the due day does", () => {
    store.finishLesson("l", "rag", { got: 3, text: "x" }, 3);
    expect(store.lastCold(store.get(), "rag")).toBeNull();
    store.finishCheck("rag", 3, 3, "early");
    expect(store.lastCold(store.get(), "rag")).toBeNull();
    vi.setSystemTime(new Date(2026, 11, 26, 9));
    expect(store.dueNow(store.get())).toEqual(["rag"]);
    store.finishCheck("rag", 3, 3, "cold");
    expect(store.lastCold(store.get(), "rag")).toMatchObject({ got: 3, of: 3 });
    expect(store.get().due.rag).toEqual({ day: "2026-12-31", gap: 1 });
  });
  it("a weak cold answer comes back tomorrow", () => {
    store.finishLesson("l", "rag", { got: 3, text: "x" }, 3);
    vi.setSystemTime(new Date(2026, 11, 27, 9));
    store.finishCheck("rag", 2, 3, "weak");
    expect(store.get().due.rag).toEqual({ day: "2026-12-28", gap: 0 });
  });
  it("the streak skips days that were not planned, and stops at a missed planned day", () => {
    const p = { ...store.empty(), started: "2026-12-14", planDays: [1, 4], activeDays: ["2026-12-17", "2026-12-21", "2026-12-24"] };
    expect(runs(p, "2026-12-24").now).toBe(3);
    expect(runs({ ...p, activeDays: ["2026-12-17", "2026-12-24"] }, "2026-12-24").now).toBe(1);
    expect(runs({ ...p, activeDays: ["2026-12-17", "2026-12-21"] }, "2026-12-24").now).toBe(2);
  });
  it("import drops bad data", () => {
    expect(store.clean({ v: 2 })).toBeNull();
    expect(store.clean("x")).toBeNull();
    const p = store.clean({ v: 1, started: "nope", day0: { rag: "ok", "BAD KEY": "x" }, planDays: [1, 9, "2"], marks: { rag: [{ day: "2026-12-24", got: 9, of: 4, kind: "cold" }, { day: "2026-12-24", got: 2, of: 4, kind: "cold", text: 5 }] }, extra: 1 })!;
    expect(p.started).toBeNull();
    expect("day0" in p).toBe(false);
    expect(p.planDays).toEqual([1]);
    expect(p.marks.rag).toEqual([{ day: "2026-12-24", got: 2, of: 4, kind: "cold", text: "" }]);
    expect("extra" in p).toBe(false);
  });
  it("reads only complete https links to a project", () => {
    const links = { a: "https://a.example/x", b: "http://a.example", c: "javascript:alert(1)", d: `https://a.example/${"x".repeat(500)}`, e: 5, "BAD KEY": "https://a.example/x" };
    expect(store.clean({ v: 1, links })!.links).toEqual({ a: "https://a.example/x" });
    expect(store.clean({ v: 1, links: ["https://a.example/x"] })!.links).toEqual({});
  });
  it("keeps what the reader built, drops the rest, and never takes it away", () => {
    const read = (builds: unknown) => store.clean({ v: 1, builds })!.builds;
    expect([read("x"), read([1]), read({ embed: null, rag: "passed" })]).toEqual([{}, {}, {}]);
    expect(read({ embed: { build: "passed", other: "shown", bad: "yes", "BAD KEY": "passed" } })).toEqual({ embed: { build: "passed", other: "shown" } });
    store.saveBuild("embed", "build", "shown");
    store.saveBuild("embed", "build", "passed");
    store.saveBuild("embed", "build", "shown");
    expect(store.get().builds).toEqual({ embed: { build: "passed" } });
    expect(store.clean(JSON.parse(JSON.stringify(store.get())))).toEqual(store.get());
  });
});

it("keeps what is finished in data from an old version, and starts a half-read lesson again", () => {
  const p = store.clean({ v: 1, started: "2026-12-10", planDays: [1, 4, 6], day0: { rag: "guess" }, lessons: { rag: { step: 4, done: "2026-12-14" }, embed: { step: 5, done: null, start: "x" } }, due: { rag: { day: "2026-12-17", gap: 1 } }, drills: { "two-models": "2026-12-19" } })!;
  expect(p).toEqual({ ...store.empty(), started: "2026-12-10", lessons: { rag: { step: "", done: "2026-12-14" }, embed: { step: "", done: null } }, due: { rag: { day: "2026-12-17", gap: 1 } }, drills: { "two-models": "2026-12-19" } });
});
