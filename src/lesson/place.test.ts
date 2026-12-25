import { describe, expect, it } from "vitest";
import { LESSONS } from "@/content/lessons";
import { LESSON_LIST } from "@/content/outline";
import type { Draft } from "@/lib/store";
import { fillOf, partsOf, placeIn } from "./place";

const lesson = LESSONS[1]!, taught = lesson.steps.length;
const at = (step: number, draft?: Partial<Draft>, within?: number) => placeIn(lesson, {
  lessons: { [lesson.id]: { step, done: null } },
  drafts: draft ? { [`l-${lesson.question}`]: { day: "2026-12-24", stage: "write", text: "", set: 0, picks: [], at: 0, ...draft } } : {},
}, within);

describe("the place in a lesson", () => {
  it("has one part for each idea, and the whole picture, the answer and the cases", () => {
    for (const l of LESSONS) {
      const parts = partsOf(l);
      expect(parts.length, l.id).toBe(l.steps.filter((s) => s.kind === "show").length + 2);
      expect(parts.reduce((a, b) => a + b), l.id).toBe(l.steps.length + 2);
    }
  });
  it("counts the same with a full lesson and with its line on the course page", () => {
    LESSONS.forEach((l) => {
      const line = LESSON_LIST.find((x) => x.id === l.id)!;
      const p = { lessons: { [l.id]: { step: 4, done: null } }, drafts: {} };
      expect(placeIn(line, p)).toEqual(placeIn(l, p));
    });
  });
  it("only grows, and is full only after the last case", () => {
    const way = [
      ...Array.from({ length: taught }, (_, i) => [at(i + 1), at(i + 1, undefined, 0.5), at(i + 1, undefined, 1)]).flat(),
      at(taught + 1), at(taught + 1, { stage: "compare" }), at(taught + 1, { stage: "cases" }), at(taught + 1, { stage: "cases", picks: [0] }), at(taught + 1, { stage: "cases", picks: [0, 0], at: 1 }),
    ];
    way.slice(1).forEach((p, i) => {
      expect(p.finished).toBeGreaterThanOrEqual(way[i]!.finished);
      expect(p.part).toBeGreaterThanOrEqual(way[i]!.part);
      expect(p.minutesLeft).toBeLessThanOrEqual(way[i]!.minutesLeft);
    });
    for (const p of way) { expect(p.finished).toBeLessThan(p.of); expect(p.minutesLeft).toBeGreaterThan(0); }
    const done = at(taught + 1, { stage: "done", picks: [0, 0, 0], at: 2 });
    expect([done.finished, done.minutesLeft]).toEqual([done.of, 0]);
    expect(fillOf(lesson, done.finished).every((share) => share === 1)).toBe(true);
  });
  it("names the answer and the cases as the last two steps", () => {
    expect([at(taught).step, at(taught + 1).step, at(taught + 1, { stage: "compare" }).step, at(taught + 1, { stage: "cases" }).step]).toEqual([taught, taught + 1, taught + 1, taught + 2]);
    expect(at(taught + 1, { stage: "cases" }).part).toBe(at(1).parts);
  });
  it("stays in the part of a question after its answer", () => {
    expect([at(2, undefined, 1).part, at(3).part]).toEqual([1, 2]);
  });
});
