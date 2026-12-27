import { expect, test } from "vitest";
import tiny from "../../../public/data/tiny_text.json";
import { UNSEEN } from "./training.data";

test("the group that the lesson calls never counted stands in the kept lesson, and never in the counted text", () => {
  const ids = UNSEEN.map((word) => tiny.vocab.indexOf(` ${word}`));
  const holds = (texts: number[][]) => texts.some((text) => text.join(",").includes(`,${ids.join(",")},`));
  const kept = tiny.kept_lesson as number[] | number[][];
  expect(ids).not.toContain(-1);
  expect(holds(Array.isArray(kept[0]) ? (kept as number[][]) : [kept as number[]])).toBe(true);
  expect(holds([...tiny.pages, ...tiny.lessons])).toBe(false);
});
