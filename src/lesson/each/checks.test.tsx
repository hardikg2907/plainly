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

  it("the right reply is further from the reference than its wrong copy, and no threshold separates them", () => {
    const [right, wrong] = data.close.scores.embeddings;
    expect(right).toBeLessThan(wrong!);
    for (const m of ["words", "embeddings"] as const) expect(data.close.copies[m].wrong).toBeGreaterThan(data.close.copies[m].n / 2);
    expect(data.close.limit.words.goodFail * data.close.limit.words.wrongPass).toBeGreaterThan(0);
    expect(data.exact.same).toBeLessThan(data.exact.right / 10);
  });

  it("code finds fewer real faults than planted ones, and far fewer without a written answer", () => {
    expect(data.found.real / data.n.real).toBeLessThan(data.found.planted / data.n.planted);
    expect(data.found.real).toBeLessThan(data.any.real);
    expect(data.foundLive.real).toBeLessThan(data.found.real / 2);
    expect(byName("wrong rule").found).toBe(0);
    expect(data.checks.length.found.real).toBe(0);
    expect(data.checks.days.failed.good).toBe(0);
    expect(data.byPlanted.filter((n) => n.found === 0).map((n) => n.name)).toEqual(["another question"]);
  });

  it("the repair fails fewer replies on other messages, and stops at as many empty promises as before", () => {
    const { here, other } = data.repair;
    expect(data.checks.promise.failed.good / data.n.good).toBeGreaterThan(0.2);
    for (const { before, after } of [other.good, other.real, other.planted]) expect(after).toBeLessThan(before);
    for (const { before, after } of [other.empty.real, other.empty.planted]) expect(after).toBe(before);
    expect(here.empty.planted.after).toBeLessThan(here.empty.planted.before);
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
    const count = `\nfailed = {name: {"real": 0, "planted": 0, "good": 0} for name in ("days", "promise", "length")}
for group, page, reply, named, allowed in checked_replies["replies"]:
    failed["days"][group] += days_check(named, allowed) == False
    failed["promise"][group] += promise_check(reply, checked_replies["pages"][page]) == False
    failed["length"][group] += len(reply.split()) > ${data.mostWords}
for name in failed:
    print(failed[name]["real"], failed[name]["planted"], failed[name]["good"])`;
    const { printed, error } = python.run(step.solution + count);
    const of = (x: { real: number; planted: number; good: number }) => `${x.real} ${x.planted} ${x.good}`;
    expect(error).toBeNull();
    expect(printed.trim().split("\n")).toEqual([data.checks.days.failed, data.repair.here.after, data.checks.length.failed].map(of));
  }, 60_000);
});
