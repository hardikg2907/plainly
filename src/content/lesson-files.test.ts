import { existsSync, globSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadFile, SCENE_FILES, sceneName } from "@/lesson/load";
import { CHECKS } from "./all-checks";
import { isListed, LESSONS } from "./lessons";
import { LESSON_IDS } from "./order";
import type { SceneId } from "./types";

const NEEDED = (id: string) => ({
  [`src/content/checks/${id}.ts`]: "nine cases",
  [`src/content/follow/${id}.ts`]: "three follow-up questions",
  [`src/components/figures/${id}.tsx`]: "the small and the large drawing of the lesson",
  [`src/lesson/each/${id}.test.tsx`]: "the test that plays the lesson. Copy the one of another lesson",
});
const own = (id: string) => globSync([`src/content/*/${id}.ts`, `src/components/figures/${id}.tsx`, `src/lesson/scenes/${id}{,-deep}.{,data.,math.}{ts,tsx}`]).sort();
/** The files of a lesson that still hold a TODO, and how many. */
const unfinished = (id: string) => own(id).flatMap((path) => {
  const todo = readFileSync(path, "utf8").split("TODO").length - 1;
  return todo ? [`${path}: write what each TODO asks for (${todo} left)`] : [];
});

describe("each lesson has all its pieces", () => {
  it.each(LESSON_IDS)("%s", (id) => {
    const lesson = LESSONS.find((l) => l.id === id);
    const missing: string[] = [];
    if (!lesson) missing.push(`src/content/lessons/${id}.ts: its id must be "${id}"`);
    else if (lesson.question !== id) missing.push(`src/content/lessons/${id}.ts: its question must be "${id}"`);
    for (const [path, what] of Object.entries(NEEDED(id))) if (!existsSync(path)) missing.push(`${path}: write ${what}`);
    if (CHECKS[id] && CHECKS[id].length !== 9) missing.push(`src/content/checks/${id}.ts: write 9 cases, not ${CHECKS[id].length}`);
    missing.push(...unfinished(id));
    if (lesson && lesson.sources.length < 3) missing.push(`src/content/lessons/${id}.ts: add 3 or more sources, with a quote for each in docs/SOURCES.md`);
    expect(missing).toEqual([]);
  });
});

it("a chapter that is ready has no TODO left in its lessons", () => {
  expect(LESSONS.filter(isListed).flatMap((l) => unfinished(l.id)), "Finish these, or set ready: false for the chapter.").toEqual([]);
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
