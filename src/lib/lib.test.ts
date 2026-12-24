import { beforeEach, describe, expect, it, vi } from "vitest";
import { QUESTIONS } from "../content/questions";
import { LESSONS } from "../content/lessons";
import { WORDS } from "../content/words";
import { DRILLS } from "../content/drills";
import { answered, data, placeOf, rank, recall } from "./search";
import * as store from "./store";

describe("search results that the lessons state", () => {
  it("keyword search finds every code, and meaning search does not", () => {
    expect(recall("keyword", "code")).toEqual({ hits: 24, n: 24 });
    expect(recall("meaning", "code").hits).toBeLessThan(20);
  });
  it("joining helps codes and hurts plain questions", () => {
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
  const all = JSON.stringify([LESSONS, DRILLS, QUESTIONS]);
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
  it("a lesson answer never moves readiness, and a cold answer on the due day does", () => {
    store.finishLesson("l", "rag", { got: 4, text: "x" }, { got: 0, text: "" }, 4);
    expect(store.readiness(store.get(), ["rag"])).toBe(0);
    store.finishCheck("rag", 4, 4, "early");
    expect(store.readiness(store.get(), ["rag"])).toBe(0);
    vi.setSystemTime(new Date(2026, 11, 26, 9));
    expect(store.dueNow(store.get())).toEqual(["rag"]);
    store.finishCheck("rag", 3, 4, "cold");
    expect(store.readiness(store.get(), ["rag"])).toBe(75);
    expect(store.get().due.rag).toEqual({ day: "2026-12-31", gap: 1 });
  });
  it("a weak cold answer comes back tomorrow", () => {
    store.finishLesson("l", "rag", { got: 4, text: "x" }, { got: 0, text: "" }, 4);
    vi.setSystemTime(new Date(2026, 11, 27, 9));
    store.finishCheck("rag", 1, 4, "weak");
    expect(store.get().due.rag).toEqual({ day: "2026-12-28", gap: 0 });
  });
  it("the streak skips days that were not planned, and stops at a missed planned day", () => {
    const p = { ...store.empty(), started: "2026-12-14", planDays: [1, 4], activeDays: ["2026-12-17", "2026-12-21", "2026-12-24"] };
    expect(store.streak(p, "2026-12-24")).toBe(3);
    expect(store.streak({ ...p, activeDays: ["2026-12-17", "2026-12-24"] }, "2026-12-24")).toBe(1);
    expect(store.streak({ ...p, activeDays: ["2026-12-17", "2026-12-21"] }, "2026-12-24")).toBe(2);
  });
  it("import drops bad data", () => {
    expect(store.clean({ v: 2 })).toBeNull();
    expect(store.clean("x")).toBeNull();
    const p = store.clean({ v: 1, started: "nope", day0: { rag: "ok", "BAD KEY": "x" }, planDays: [1, 9, "2"], marks: { rag: [{ day: "2026-12-24", got: 9, of: 4, kind: "cold" }, { day: "2026-12-24", got: 2, of: 4, kind: "cold", text: 5 }] }, extra: 1 })!;
    expect(p.started).toBeNull();
    expect(p.day0).toEqual({ rag: "ok" });
    expect(p.planDays).toEqual([1]);
    expect(p.marks.rag).toEqual([{ day: "2026-12-24", got: 2, of: 4, kind: "cold", text: "" }]);
    expect("extra" in p).toBe(false);
  });
});
