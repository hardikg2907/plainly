// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { BY_WEIGHT, lesson } from "@/content/lessons/testset";
import data from "@/data/testset.json";
import { testLesson } from "./test-lesson";

testLesson(lesson);

// A changed grade changes the counts. These are the things that the words say about them.
describe("the counts still tell the story of testset", () => {
  const names = data.names.map((n) => n.name);

  it("the replies that the lesson follows keep their grades", () => {
    const { a037, a048, a030, a053, a118 } = data.followed;
    expect([a037.names, a048.names, a030.names, a053.names]).toEqual([["wrong yes or no"], ["empty promise"], ["wrong rule"], []]);
    expect([a053.grade, a118.grade]).toEqual(["good", "out"]);
  });

  it("harm moves the empty promise up, and every wrong yes or no is a step message", () => {
    expect(names[0]).toBe("wrong yes or no");
    expect(BY_WEIGHT.indexOf("empty promise")).toBeLessThan(names.indexOf("empty promise"));
    expect(data.names[0]!.kinds.step).toBe(data.names[0]!.count);
    expect(Math.round((10 * data.names.find((n) => n.name === "empty promise")!.count) / data.graded)).toBe(1);
  });

  it("about half failed, and the messages without an answer fail by claims and offers", () => {
    expect(data.bad / data.graded).toBeGreaterThan(0.45);
    expect(data.bad / data.graded).toBeLessThan(0.55);
    expect(data.noneClaims).toBe(data.kinds.none.bad);
  });

  it("a name comes late, from the messages with an order at the end of the list", () => {
    const last = data.first.at(-1)!;
    expect(data.first.filter((f) => f.reply < 10)).toHaveLength(4);
    expect(last.reply).toBeGreaterThanOrEqual(data.orderFrom);
    expect(data.plainAfterOrder).toBe(0);
    const late = data.names.find((n) => n.name === last.name)!;
    expect(late.withOrder).toBe(late.count);
  });
});
