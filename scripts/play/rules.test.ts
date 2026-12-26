import { describe, expect, it } from "vitest";
import { ANSWER_SCROLL_ALLOWED, desktopOf, judge, type Measure, playsWrong, readArgs, wrongNumber } from "./rules.ts";

const LESSONS = ["docs", "chunk"];
const read = (...argv: string[]) => readArgs(argv, LESSONS);

describe("the arguments", () => {
  it("plays all lessons at two sizes without any", () => {
    expect(read()).toMatchObject({ names: LESSONS, paths: [], timing: false });
    expect(read().sizes.map((s) => [s.width, s.height, s.theme])).toEqual([[1440, 790, "light"], [375, 667, "dark"]]);
  });
  it("plays only what is named", () => {
    expect(read("chunk", "--timing")).toMatchObject({ names: ["chunk"], paths: [], timing: true });
    expect(read("/words", "/follow/docs")).toMatchObject({ names: [], paths: ["/words", "/follow/docs"] });
  });
  it("gives wrong answers on the first phone, and on the second desktop", () => {
    const wrong = (sizes: ReturnType<typeof read>["sizes"]) => sizes.filter((s) => playsWrong(s, sizes)).map((s) => s.name);
    expect(wrong(read().sizes)).toEqual(["375x667-dark"]);
    expect(wrong(read("--sizes=1440x790-light,375x760-light,1440x790-dark,375x667-dark").sizes)).toEqual(["375x760-light", "1440x790-dark"]);
  });
  it("replaces the sizes, and finds the desktop one", () => {
    const { sizes } = read("--sizes=375x760-light,1280x700-dark");
    expect(desktopOf(sizes).name).toBe("1280x700-dark");
    expect(desktopOf(sizes.slice(0, 1)).name).toBe("375x760-light");
  });
  it.each(["chnk", "--fast", "--sizes=375x760", "--sizes="])("refuses %s", (arg) => expect(() => read(arg)).toThrow());
});

const nothing: Measure = { sideways: [], boxes: [], cut: [], shortened: [] };
const box = (over: number, onlyButton = true) => ({ ...nothing, boxes: [{ name: "lesson-sides", over, onlyButton }] });

describe("a fault", () => {
  it("is sideways scroll or cut text on any screen", () => {
    expect(judge({ ...nothing, sideways: ["the page, by 4 px"], cut: ["Refund"] }, "done", 1440).faults).toHaveLength(2);
  });
  it("is scroll on a thought or a question, and not on a build or the done page", () => {
    for (const kind of ["thought", "question"] as const) expect(judge(box(2), kind, 375).faults).toEqual(["lesson-sides scrolls by 2 px"]);
    for (const kind of ["build", "done", "page"] as const) expect(judge(box(500), kind, 375).faults).toEqual([]);
  });
  it("allows a small scroll on an answer of a phone, when only the button is below", () => {
    expect(judge(box(ANSWER_SCROLL_ALLOWED), "answer", 375)).toEqual({ faults: [], notes: [`lesson-sides scrolls by ${ANSWER_SCROLL_ALLOWED} px`] });
    expect(judge(box(ANSWER_SCROLL_ALLOWED + 1), "answer", 375).faults).toHaveLength(1);
    expect(judge(box(10, false), "answer", 375).faults).toHaveLength(1);
    expect(judge(box(10), "answer", 1440).faults).toHaveLength(1);
  });
  it("is not text that ends with … by design", () => {
    expect(judge({ ...nothing, shortened: ["Refund"] }, "thought", 375).faults).toEqual([]);
  });
});

it("gives a wrong number that the field accepts", () => {
  expect(wrongNumber(3, 0)).toBe(2);
  expect(wrongNumber(0, 0)).toBe(1);
});
