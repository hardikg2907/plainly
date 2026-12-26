import { existsSync, readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Figure, LargeFigure } from "@/components/figures";
import { loadFile, SCENE_FILES, sceneName } from "@/lesson/load";
import { CHECKS } from "./all-checks";
import { LESSONS } from "./lessons";
import { LESSON_IDS } from "./order";
import type { SceneId } from "./types";

const FILES = (id: string) => ({
  [`src/content/checks/${id}.ts`]: "nine cases",
  [`src/content/follow/${id}.ts`]: "three follow-up questions",
});
const own = (id: string) => [`lessons/${id}.ts`, `questions/${id}.ts`, `checks/${id}.ts`, `follow/${id}.ts`].map((p) => `src/content/${p}`).concat(`src/lesson/scenes/${id}.tsx`, `src/lesson/scenes/${id}-deep.tsx`);
const empty = (svg: string) => !/<(path|rect|circle|g)\b/.test(svg);

describe("each lesson has all its pieces", () => {
  it.each(LESSON_IDS)("%s", (id) => {
    const lesson = LESSONS.find((l) => l.id === id);
    const missing: string[] = [];
    if (!lesson) missing.push(`src/content/lessons/${id}.ts: its id must be "${id}"`);
    else if (lesson.question !== id) missing.push(`src/content/lessons/${id}.ts: its question must be "${id}"`);
    for (const [path, what] of Object.entries(FILES(id))) if (!existsSync(path)) missing.push(`${path}: write ${what}`);
    if (CHECKS[id] && CHECKS[id].length !== 9) missing.push(`src/content/checks/${id}.ts: write 9 cases, not ${CHECKS[id].length}`);
    for (const path of own(id).filter((p) => existsSync(p))) {
      const todo = readFileSync(path, "utf8").split("TODO").length - 1;
      if (todo) missing.push(`${path}: write the text in place of each TODO (${todo} left)`);
    }
    if (lesson && lesson.sources.length < 3) missing.push(`src/content/lessons/${id}.ts: add 3 or more sources, with a quote for each in docs/SOURCES.md`);
    if (empty(renderToStaticMarkup(createElement(Figure, { lesson: id }))) || empty(renderToStaticMarkup(createElement(LargeFigure, { lesson: id })))) missing.push(`src/components/figures.tsx: draw "${id}" in SMALL and in LARGE`);
    expect(missing).toEqual([]);
  });
});

it("each scene has one name, and a component with that name in its file", async () => {
  const names = Object.values(import.meta.glob<Record<string, string[]>>("../lesson/scenes/*.names.ts", { eager: true, import: "default" })).flatMap((files) => Object.values(files).flat());
  expect(names.filter((n, i) => names.indexOf(n) !== i), "Two lessons use these scene names. Change one of them.").toEqual([]);
  for (const [id, file] of Object.entries(SCENE_FILES)) {
    expect(existsSync(`src/lesson/scenes/${file}.tsx`), `Write src/lesson/scenes/${file}.tsx, which draws the scene "${id}".`).toBe(true);
    expect(await loadFile(file), `src/lesson/scenes/${file}.tsx needs a component ${sceneName(id as SceneId)}.`).toHaveProperty(sceneName(id as SceneId));
  }
  // It loads every picture file, so it takes longer with each new lesson.
}, 30_000);
