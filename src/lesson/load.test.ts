// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LESSONS } from "@/content/lessons";
import { ROUNDS } from "@/follow/rounds";
import { panelsOf, panelsOfRound } from "./every-panel";

// Each case starts with nothing loaded, so a file that `prepare` forgets is still on its way afterwards.
beforeEach(() => vi.resetModules());

async function missing(prepare: (load: typeof import("./load")) => Promise<unknown>, panels: ReturnType<typeof panelsOf>) {
  const load = await import("./load");
  await prepare(load);
  return load.filesFor(panels).filter((f) => (load.loadFile(f) as { status?: string }).status !== "fulfilled");
}

describe("prepare", () => {
  it.each(LESSONS.map((l) => [l.id, l] as const))("loads the text and every picture of the lesson %s", async (id, lesson) => {
    const view = async () => (await import("@/views/lesson")).prepare(id);
    expect(await missing(view, panelsOf(lesson.steps))).toEqual([]);
    expect(await (await import("./load")).loadLesson(id)).toEqual(lesson);
  });

  it.each(Object.keys(ROUNDS))("loads every picture of the round %s", async (id) => {
    const { round } = await ROUNDS[id]!.load();
    const view = async () => (await import("@/views/follow")).prepare(id);
    expect(await missing(view, panelsOfRound(round))).toEqual([]);
  });

  it("does not fail for an unknown id", async () => {
    for (const id of ["nothing", "constructor"]) {
      await expect((await import("@/views/lesson")).prepare(id)).resolves.toBeUndefined();
      await expect((await import("@/views/follow")).prepare(id)).resolves.toBeUndefined();
    }
  });
});
