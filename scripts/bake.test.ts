import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { describe, expect, it } from "vitest";
import * as drills from "@/content/drills";
import * as lessons from "@/content/lessons";
import * as lines from "@/content/lines";
import * as outline from "@/content/outline";
import * as projects from "@/content/projects";
import { bakeSource } from "./bake";

const run = (code: string) => import(/* @vite-ignore */ `data:text/javascript,${encodeURIComponent(code)}`);

describe("bakeSource", () => {
  it.each([["drills", drills], ["projects", projects], ["outline", outline], ["lines", lines]])("keeps every value and function of %s", async (name, real) => {
    const code = bakeSource(readFileSync(`src/content/${name}.ts`, "utf8"), real)!;
    expect(code).not.toMatch(/^import/m);
    const baked = await run(stripTypeScriptTypes(code));
    for (const [key, value] of Object.entries(real)) if (typeof value !== "function") expect(JSON.stringify(baked[key]) === JSON.stringify(value), key).toBe(true);
    if (name === "drills") expect(baked.drillOf(drills.DRILLS[1]!.id)).toEqual(drills.DRILLS[1]);
  });
  it("refuses a file whose function needs a value that it would remove", () => {
    expect(bakeSource(`const n = 2;\nexport const twice = (x) => x * n;`, { twice: () => 0 })).toBeNull();
  });
  it("refuses values that are not plain data", () => {
    expect(bakeSource(`export const a = [() => 1];`, { a: [() => 1] })).toBeNull();
    expect(bakeSource(`export const a = new Map();`, { a: new Map([[1, 2]]) })).toBeNull();
  });
});

it("the outline follows the content", () => {
  const listed = [...outline.LESSON_LIST, ...outline.HIDDEN_LESSONS].map((l) => [l.id, l.steps.length]);
  expect(listed.sort()).toEqual(lessons.LESSONS.map((l) => [l.id, l.steps.length]).sort());
  expect(outline.DRILL_LIST.map((d) => d.id)).toEqual(drills.DRILLS.filter((d) => outline.LESSON_LIST.some((l) => l.id === d.lesson)).map((d) => d.id));
});

it("reads the names in a pattern, so such a file is still plain data", () => {
  expect(bakeSource(`const { a, b: c, ...d } = x;\nconst [e = 1] = y;\nexport const n = a + c + d + e;`, { n: 4 })).toBe("export const n = 4;");
});
