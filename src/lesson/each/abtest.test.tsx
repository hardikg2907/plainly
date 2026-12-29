// @vitest-environment jsdom
import { expect, it } from "vitest";
import { lesson } from "@/content/lessons/abtest";
import { DAY4 } from "../scenes/abtest.data";
import { testLesson } from "./test-lesson";

testLesson(lesson);

it("keeps the gap of the guard question inside 3 standard errors", () => {
  expect([DAY4.gap, DAY4.limit]).toEqual([3.5, "5.7"]);
});
