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
    const left = await missing(view, panelsOf(lesson.steps));
    const load = await import("./load");
    expect(left.filter((f) => !load.laterFiles(id).includes(f))).toEqual([]);
    expect(await load.loadLesson(id)).toEqual(lesson);
  }, 20_000);

  it("waits for the late pictures when the reader comes back to them", async () => {
    const embed = LESSONS.find((l) => l.id === "embed")!;
    const step = embed.steps.find((s) => panelsOf([s]).some((p) => p.p === "scene" && p.id === "arrows"))!;
    const view = async () => {
      (await import("@/lib/store")).saveStep(embed.id, step.id);
      await (await import("@/views/lesson")).prepare(embed.id);
    };
    expect(await missing(view, panelsOf([step]))).toEqual([]);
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
