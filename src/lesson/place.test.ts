import { describe, expect, it } from "vitest";
import { isListed, LESSONS } from "@/content/lessons";
import { ideaMinutes } from "@/content/minutes";
import { lineOf } from "@/content/lines";
import type { Draft, Progress } from "@/lib/store";
import { deep } from "./deep.fixture";
import { lessonState, nameAt, partsOf, placeAtEnd, placeIn } from "./place";

const lesson = LESSONS[1]!, taught = lesson.steps.length;
const at = (step: number, draft?: Partial<Draft>, within?: number) => placeIn(lesson, {
  lessons: { [lesson.id]: { step: nameAt(lesson, step), done: null } },
  drafts: draft ? { [`l-${lesson.question}`]: { day: "2026-12-24", stage: "write", text: "", set: 0, picks: [], at: 0, ...draft } } : {},
  gaps: {},
}, within);

describe("the place in a lesson", () => {
  it("has one part for each idea, each build and the cases", () => {
    for (const l of LESSONS) {
      const parts = partsOf(l);
      expect(parts.length, l.id).toBe(l.steps.filter((s) => s.kind === "show" || s.kind === "build").length + 1);
      expect(parts.reduce((a, b) => a + b), l.id).toBe(l.steps.length + 1);
    }
  });
  it("counts the same with a full lesson and with its line on the course page", () => {
    LESSONS.filter(isListed).forEach((l) => {
      const line = lineOf(l.id), end = l.steps.length + 1;
      const same = (step: number, draft?: Partial<Draft>, gaps: Progress["gaps"] = {}) => {
        const p = { lessons: { [l.id]: { step: nameAt(l, step), done: null } }, drafts: draft ? { [`l-${l.question}`]: { day: "2026-12-24", stage: "write" as const, text: "", set: 0, picks: [], at: 0, ...draft } } : {}, gaps };
        expect(placeIn(line, p), `${l.id}, step ${step}`).toEqual(placeIn({ ...l, idea: ideaMinutes(l) }, p));
      };
      for (let step = 0; step <= end; step++) same(step);
      for (const draft of [{}, { stage: "compare" }, { stage: "cases" }, { stage: "cases", picks: [0, 0], at: 1 }] satisfies Partial<Draft>[]) same(end, draft);
      l.steps.forEach((s, i) => { if (s.kind === "build") same(i + 1, undefined, { [l.id]: { [s.id]: { at: 1, typed: [], right: [["x"]], shown: [] } } }); });
    });
  });
  it("only grows, and is full only after the last case", () => {
    const way = [
      ...Array.from({ length: taught }, (_, i) => [at(i + 1), at(i + 1, undefined, 0.5), at(i + 1, undefined, 1)]).flat(),
      at(taught + 1), at(taught + 1, { stage: "cases" }), at(taught + 1, { stage: "cases", picks: [0] }), at(taught + 1, { stage: "cases", picks: [0, 0], at: 1 }),
    ];
    way.slice(1).forEach((p, i) => {
      expect(p.share).toBeGreaterThanOrEqual(way[i]!.share);
      expect(p.part).toBeGreaterThanOrEqual(way[i]!.part);
      expect(p.minutesLeft).toBeLessThanOrEqual(way[i]!.minutesLeft);
    });
    for (const p of way) { expect(p.share).toBeLessThan(1); expect(p.minutesLeft).toBeGreaterThan(0); }
    const done = at(taught + 1, { stage: "done", picks: [0, 0, 0], at: 2 });
    // The test keeps the lesson open, so only the state differs.
    expect({ ...done, state: "finished" }).toEqual(placeAtEnd(lesson));
  });
  it("names the whole picture and the cases as the last two parts, also for a draft from an older ending", () => {
    const { parts } = at(1);
    expect([at(taught).part, at(taught + 1).part, at(taught + 1, { stage: "compare" }).part, at(taught + 1, { stage: "cases" }).part]).toEqual([parts - 1, parts, parts, parts]);
  });
  it("stays in the part of a question after its answer", () => {
    expect([at(2, undefined, 1).part, at(3).part]).toEqual([1, 2]);
  });
});

describe("a lesson with a place to stop", () => {
  const line = { ...deep, idea: 2 }, names = [...deep.steps.map((s) => s.id), "end"];
  const place = (step: string, done: string | null = null) => placeIn(line, { lessons: { embed: { step, done } }, drafts: {}, gaps: {} });

  it("knows four states", () => {
    expect(["", ...names].map((s) => lessonState(deep, { step: s, done: null }))).toEqual(["new", "started", "started", "started", "idea", "idea", "idea", "idea"]);
    expect(lessonState(deep, { step: "", done: "2026-12-24" })).toBe("finished");
    expect([lessonState(deep, undefined), lessonState(deep, { step: "gone", done: null })]).toEqual(["new", "new"]);
    expect(place("two").state).toBe("idea");
    // Without a place to stop there is no half.
    expect(lessonState({ ...lesson, steps: lesson.steps.filter((s) => s.kind !== "rest") }, { step: "end", done: null })).toBe("started");
  });
  it("has the idea full at the place to stop, and exactly the time of the second half left", () => {
    for (const step of ["rest", "two"]) { expect(place(step).fill).toEqual([1, 0, 0, 0]); expect(place(step).minutesLeft).toBe(line.minutes - line.idea); }
    expect(names.map((s) => place(s).part)).toEqual([1, 1, 1, 2, 2, 3, 4]);
  });
  it("leaves most of the time to the build", () => {
    expect(place("build").minutesLeft - place("end").minutesLeft).toBeGreaterThanOrEqual(4);
    const left = names.map((s) => place(s).minutesLeft);
    expect(left).toEqual([...left].sort((a, b) => b - a));
  });
});
