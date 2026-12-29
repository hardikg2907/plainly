// @vitest-environment jsdom
import { beforeAll, describe, expect, it } from "vitest";
import { lesson } from "@/content/lessons/checks";
import data from "@/data/checks.json";
import { HANDS } from "@/lesson/scenes/checks.data";
import { dataOf, type Python, startPython } from "@/worker/python.fixture";
import { testLesson } from "./test-lesson";

testLesson(lesson);

// A changed grade or a changed rule changes the counts. These are the things that the words say about them.
describe("the counts still tell the story of checks", () => {
  const byName = (name: string) => data.byName.find((n) => n.name === name)!;

  it("the right reply is further from the reference than its wrong copy, by both scores", () => {
    const [right, wrong] = data.close.scores.embeddings;
    expect(right).toBeLessThan(wrong!);
    expect(data.close.scores.words[0]).toBeLessThan(data.close.scores.words[1]!);
    expect(data.close.pairs.words.wrong).toBeGreaterThan(data.close.pairs.words.n / 2);
    expect(data.close.references.words.wrong).toBeLessThan(data.close.references.words.n / 4);
    expect(data.exact.same).toBe(0);
  });

  it("code finds fewer real faults than planted ones, and none of the claims unless they promise something", () => {
    expect(data.found.real / data.n.real).toBeLessThan(data.found.planted / data.n.planted);
    expect(data.found.real).toBeLessThan(data.any.real);
    expect(byName("wrong rule").found).toBe(0);
    expect(byName("not on the page")).toMatchObject({ found: 1, by: { promise: 1 } });
    expect(data.byPlanted.filter((n) => n.found === 0).map((n) => n.name)).toEqual(["another question"]);
    expect(data.words.real).toBeGreaterThan(data.mostWords * 0.8);
    expect(data.words.good).toBeLessThan(data.words.real / 2 + 1);
  });

  it("the promise check fails good replies, and its repair fails fewer and catches fewer, on other replies too", () => {
    const { here, other } = data.repair;
    expect(data.checks.promise.failed.good / data.n.good).toBeGreaterThan(0.2);
    for (const { before, after } of [other.good, other.real, other.planted]) expect(after).toBeLessThan(before);
    for (const group of ["real", "planted", "good"] as const) expect(here.after[group]).toBeLessThan(here.before[group]);
  });

  it("every good reply that the yes-or-no check fails has no Yes or No", () => {
    expect(data.unread.good).toBe(data.checks.yesno.failed.good);
  });

  it("the shared-word score of the two replies that the reader counts by hand", () => {
    expect(HANDS.right).toMatchObject({ same: 2, all: 14 });
    expect(HANDS.wrong).toMatchObject({ same: 7, all: 9 });
    expect(HANDS.asked.score).toBeCloseTo(0.71, 2);
  });
});

// The script and the build hold one promise rule. When one of them changes, their counts differ.
describe("the build of checks counts as the script does", () => {
  const step = lesson.steps.find((s) => s.kind === "build")!;
  let python: Python;
  beforeAll(async () => { python = await startPython(); }, 60_000);

  it("fails the same replies with the days, promise and length checks", () => {
    if (step.kind !== "build") throw new Error("no build");
    python.prepare(step.given!, JSON.stringify(dataOf(step)));
    const count = `\nfor check in (days_fails, promise_fails, length_fails):\n    said = groups(check)\n    print(sum(said["real"]), sum(said["planted"]), sum(said["good"]))`;
    const { printed, error } = python.run(step.solution + count);
    const of = (x: { real: number; planted: number; good: number }) => `${x.real} ${x.planted} ${x.good}`;
    expect(error).toBeNull();
    expect(printed.trim().split("\n")).toEqual([data.checks.days.failed, data.repair.here.after, data.checks.length.failed].map(of));
  }, 60_000);
});
