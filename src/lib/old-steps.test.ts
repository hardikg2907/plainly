import { describe, expect, it } from "vitest";
import { LESSONS } from "@/content/lessons";
import { ROUNDS } from "@/follow/rounds";
import { indexOf, placeIn } from "@/lesson/place";
import { reached } from "@/lesson/parts";
import { readBackup } from "@/progress/backup";
import { LAST, stepName } from "./old-steps";
import * as store from "./store";

/** Every lesson had four ideas with a question, then the whole picture, and then the last question. */
const OLD_STEPS = 9;

describe("progress from the time when a step had a number", () => {
  it.each(LESSONS.map((l) => [l.id, l] as const))("%s opens at the idea where the reader was", (id, lesson) => {
    const steps = Array.from({ length: OLD_STEPS + 1 }, (_, i) => stepName(id, i + 1));
    const places = steps.map((s) => indexOf(lesson, s));
    // Every name exists, a later number never opens an earlier place, and an idea starts with its picture.
    for (const [i, at] of places.entries()) {
      expect(at, `${id} ${i + 1}`).toBeGreaterThan(0);
      if (i) expect(at, `${id} ${i + 1}`).toBeGreaterThanOrEqual(places[i - 1]!);
      if (steps[i] !== LAST) expect(lesson.steps[at - 1]!.kind, `${id} ${i + 1}`).toBe("show");
    }
    expect(steps[0]).toBe(lesson.steps[0]!.id);
    // The whole picture stood last, and now a place to stop can come after it.
    const rest = lesson.steps.findIndex((s) => s.kind === "rest");
    expect(steps[8]).toBe(lesson.steps.at(rest < 0 ? -1 : rest - 1)!.id);
    expect(steps[9]).toBe(LAST);
    // An idea and its question are the same place.
    for (const i of [0, 2, 4, 6]) expect(steps[i + 1]).toBe(steps[i]);
  });
  it("starts again for a number or a name that cannot be right", () => {
    for (const bad of [0, -1, 2.5, NaN, null, undefined, "no such step", "A B", {}, []]) expect(indexOf(LESSONS[2]!, stepName("embed", bad)), String(bad)).toBe(0);
    expect(stepName("toString", 3)).toBe("");
  });
  it("keeps a name", () => {
    for (const l of LESSONS) for (const s of [...l.steps.map((x) => x.id), LAST, ""]) expect(stepName(l.id, s)).toBe(s);
  });
});

describe("a real export of the site before", () => {
  const embed = LESSONS.find((l) => l.id === "embed")!, scale = LESSONS.find((l) => l.id === "scale")!;
  const OLD = {
    v: 1, started: "2026-12-10", planDays: [1, 4, 6], plans: [], activeDays: ["2026-12-10", "2026-12-14"],
    lessons: { model: { step: 0, done: "2026-12-10" }, rag: { step: 4, done: "2026-12-14" }, embed: { step: 5, done: null }, scale: { step: 10, done: null } },
    marks: { model: [{ day: "2026-12-10", got: 3, of: 3, kind: "lesson", text: "my words", cases: true }] }, due: { model: { day: "2026-12-17", gap: 1 } },
    drills: {}, drillDays: {}, projects: {}, drafts: { "l-scale": { day: "2026-12-14", stage: "cases", text: "half", set: 0, picks: [1], at: 1 } },
    rounds: { rag: { step: 3, picks: [1], days: [] } },
  };
  it("comes in with every lesson, answer and round", async () => {
    const back = await readBackup(new File([JSON.stringify(OLD)], "plainly.json"));
    if (!back.ok) throw new Error("the import failed");
    const p = back.data;
    expect(p).toEqual({ ...OLD, builds: {}, gaps: {}, lessons: { model: { step: "", done: "2026-12-10" }, rag: { step: "page", done: "2026-12-14" }, embed: { step: "closest", done: null }, scale: { step: LAST, done: null } } });
    // In the middle of a lesson, the reader is at the same idea, and the ideas before it are open.
    expect(embed.steps[indexOf(embed, p.lessons.embed!.step) - 1]!.kind).toBe("show");
    expect(placeIn(embed, p).part).toBe(3);
    expect(reached(embed, p)).toBe(3);
    // In the three cases, the answered one stays answered.
    expect(reached(scale, p)).toBe(scale.steps.filter((s) => s.kind === "show").length + 1);
    expect(ROUNDS.rag).toBeTruthy();
    expect(p.rounds.rag).toEqual(OLD.rounds.rag);
  });
  it("does not change when it comes in twice", () => {
    const once = store.clean(OLD)!;
    expect(store.clean(JSON.parse(JSON.stringify(once)))).toEqual(once);
  });
});
