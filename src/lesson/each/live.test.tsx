// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { lesson } from "@/content/lessons/live";
import data from "@/data/live.json";
import daily from "../../../public/data/daily_passes.json";
import { CLICKS } from "@/lesson/scenes/live.data";
import { testLesson } from "./test-lesson";

testLesson(lesson);

const line = (normal: number, graded: number) => normal - data.errors * Math.sqrt((normal * (1 - normal)) / graded);

// A changed seed or rule changes the numbers. These are the things that the words say about them.
describe("the simulated days still tell the story of live", () => {
  const [picked, single, week, two] = data.rules as [Rule, Rule, Rule, Rule];
  type Rule = (typeof data.rules)[number];

  it("each of the other rules pays with more false alarms or a later alert", () => {
    expect(data.naive.every).toBeLessThan(10);
    expect(picked.quiet).toBeGreaterThan(5 * week.quiet);
    expect(two.quiet).toBeGreaterThan(3 * week.quiet);
    expect(single.quiet).toBeGreaterThan(week.quiet);
    expect(single.half).toBeGreaterThan(week.half);
    expect(data.both.quiet).toBeGreaterThan(Math.max(single.quiet, week.quiet));
  });

  it("more graded replies bring the alert sooner, and single days win only on a large fall", () => {
    const [a, b, c] = data.week.days;
    expect([a! > b!, b! > c!]).toEqual([true, true]);
    expect(data.judge.days).toBeGreaterThan(a!);
    expect(data.small.week).toBeLessThan(data.small.day);
    expect(data.day.big).toBeLessThan(c!);
  });

  it("enough graded replies put the line about at the new share", () => {
    [data.fell, data.less].forEach((after, i) => expect(Math.abs(line(data.normal, data.choose[i]!.graded * data.window) - after)).toBeLessThan(0.002));
    expect(data.choose[0]!.half).toBe(data.choose[1]!.half);
  });

  it("quality that moves between days breaks the rule, more so with more replies, and a lower line mends it", () => {
    const { quiet, lower } = data.moving;
    quiet.forEach((q, i) => expect(q).toBeGreaterThan(2 * data.week.quiet[i]!));
    expect([quiet[1]! > quiet[0]!, quiet[2]! > quiet[1]!]).toEqual([true, true]);
    lower.forEach((l, i) => expect(l).toBeLessThanOrEqual(data.week.quiet[i]!));
  });

  it("a total and a judged share that stay over their lines are found late", () => {
    expect(data.group.total).toBeGreaterThan(data.group.line);
    expect(data.judge.after).toBeGreaterThan(data.judge.line);
    expect(data.group.days).toBeGreaterThan(5 * data.group.ownDays);
  });

  it("two apps with the same replies give click shares that differ a lot", () => {
    expect(CLICKS.b.share - CLICKS.a.share).toBeGreaterThan(40);
  });

  it("the one try has no alert on its quiet days, and then the first one on the middle day", () => {
    const { graded, quiet, passed } = data.series;
    expect(daily).toEqual(passed.map((n) => [n, graded]));
    const rung = passed.map((_, i) => i).filter((i) => i >= data.window - 1 && passed.slice(i - data.window + 1, i + 1).reduce((s, x) => s + x, 0) / (graded * data.window) < line(data.normal, graded * data.window));
    expect(rung[0]! - quiet + 1).toBe(data.week.days[0]);
  });
});
