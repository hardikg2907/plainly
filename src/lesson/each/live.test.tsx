// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { lesson } from "@/content/lessons/live";
import data from "@/data/live.json";
import daily from "../../../public/data/daily_passes.json";
import { CLICKS } from "@/lesson/scenes/live.data";
import { testLesson } from "./test-lesson";

testLesson(lesson);

// A changed seed or rule changes the numbers. These are the things that the words say about them.
describe("the simulated days still tell the story of live", () => {
  it("the line picked by hand alerts every week or two, and the rule of 7 days rarely", () => {
    expect(data.naive.every[0]).toBeLessThan(10);
    expect(Math.max(...data.week.quiet)).toBeLessThan(20);
    for (const two of data.week.quietTwo) expect(two).toBeGreaterThan(50);
  });

  it("more graded replies, and no judge, bring the alert sooner", () => {
    const [a, b, c] = data.week.days;
    expect([a! > b!, b! > c!]).toEqual([true, true]);
    data.week.days.forEach((d, i) => expect(data.judge.days[i]!).toBeGreaterThan(d));
    expect(data.few.days).toBeGreaterThan(a!);
    expect(data.week.less[0]!).toBeLessThan(data.day.less[0]!);
  });

  it("a small group is found far later in the total than alone", () => {
    expect(data.group.days).toBeGreaterThan(5 * data.group.ownDays);
  });

  it("two apps with the same replies give click shares that differ a lot", () => {
    expect(CLICKS.b.share - CLICKS.a.share).toBeGreaterThan(40);
  });

  it("the one try has no alert on its quiet days, and then the first one on the middle day", () => {
    const { graded, quiet, passed } = data.series;
    expect(passed).toEqual(daily);
    const graded7 = graded * data.window;
    const line = data.normal - data.errors * Math.sqrt((data.normal * (1 - data.normal)) / graded7);
    const rung = passed.map((_, i) => i).filter((i) => i >= data.window - 1 && passed.slice(i - data.window + 1, i + 1).reduce((s, x) => s + x, 0) / graded7 < line);
    expect(rung[0]! - quiet + 1).toBe(data.week.days[0]);
  });
});
