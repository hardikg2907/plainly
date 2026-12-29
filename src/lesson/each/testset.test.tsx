// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { lesson } from "@/content/lessons/testset";
import data from "@/data/testset.json";
import { BY_WEIGHT } from "@/lesson/scenes/testset.data";
import { testLesson } from "./test-lesson";

testLesson(lesson);

// A changed grade changes the counts. These are the things that the words say about them.
describe("the counts still tell the story of testset", () => {
  const names = data.names.map((n) => n.name);

  it("the replies that the lesson follows keep their grades", () => {
    const { a037, a048, a006, a053, a039, a097, a036, a118 } = data.followed;
    expect([a037.names, a048.names, a006.names, a053.names]).toEqual([["wrong yes or no"], ["not on the page", "empty promise"], ["wrong rule"], []]);
    expect([a039.names, a097.names]).toEqual([["not on the page"], ["wrong count"]]);
    expect([a053.grade, a036.grade, a118.grade]).toEqual(["good", "good", "out"]);
  });

  it("harm moves the empty promise from a shared second place to first", () => {
    const count = (name: string) => data.names.find((n) => n.name === name)!.count;
    expect(names[0]).toBe("wrong yes or no");
    expect(count("empty promise")).toBe(count("not on the page"));
    expect(data.names.filter((n) => n.count > count("empty promise"))).toHaveLength(1);
    expect(BY_WEIGHT.slice(0, 2).map((m) => m.name)).toEqual(["empty promise", "wrong yes or no"]);
    expect(Math.round((10 * count("empty promise")) / data.graded)).toBe(1);
  });

  it("about half failed, one group holds every wrong yes or no, and the messages without an answer fail by claims and offers", () => {
    expect(data.bad / data.graded).toBeGreaterThan(0.45);
    expect(data.bad / data.graded).toBeLessThan(0.55);
    expect(data.names[0]!.kinds.step).toBe(data.names[0]!.count);
    expect(data.noneClaims).toBe(data.kinds.none.bad);
  });

  it("the extra line repairs most of what it aims at, and breaks some cases that passed", () => {
    const { none, passed } = data.line;
    expect([none.n, passed.n]).toEqual([data.kinds.none.n, data.graded - data.bad - none.before]);
    expect(none.after).toBeGreaterThan(none.before);
    expect(none.after - none.before).toBe(none.repaired - none.broken);
    expect(passed.lost).toBeGreaterThan(0);
    expect([none.items.filter(([, after]) => after).length, passed.items.filter((answers) => !answers).length]).toEqual([none.after, passed.lost]);
  });

  it("the two replies that the lesson shows from that run", () => {
    expect(data.line.helped.after).toContain("information about a dark mode");
    expect(data.line.lost.before).toContain("150 €");
    expect(data.line.lost.after).not.toContain("150");
  });
});
