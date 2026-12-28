import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { loadPopover } from "@/components/lazy-popover";
import { loadWords } from "@/components/rich-text";
import type { Lesson } from "@/content/types";
import * as store from "@/lib/store";
import { dataOf, fitsTogether, type Python, solves, startPython } from "@/worker/python.fixture";
import { loadBuild } from "../build-place";
import { loadLessonWords } from "../lesson-words";
import { laterFiles, loadChoose, loadFile, loadLessonPage } from "../load";
import { optionOrder } from "../logic";
import { Player } from "../player";
import { loadOver } from "../use-over";

// These tests leave a result faster than a person can read it. seen.test.tsx covers the wait.
vi.mock("@/lesson/seen", async (real) => ({ ...(await real<typeof import("@/lesson/seen")>()), seen: () => true }));

// jsdom has no layout and no pointer capture, and the list to choose from asks for both.
Element.prototype.scrollIntoView ??= () => {};
Element.prototype.hasPointerCapture ??= () => false;
globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} };
window.scrollTo = () => {};

const button = (name: string | RegExp) => screen.getByRole("button", { name });
const ask = () => document.getElementById("ask")!.textContent;

/** What every lesson must pass. Each lesson has a file of its own here, so that one lesson can be tested alone, and all of them at the same time. */
export function testLesson(lesson: Lesson) {
  const { id } = lesson;
  afterEach(cleanup);

  it(`${id} plays every beat and every question to the end`, async () => {
    // Only what this lesson needs, as the site loads it.
    await Promise.all([loadPopover(), loadOver(), loadChoose(), loadBuild(), loadWords(), loadLessonWords(id), loadLessonPage(id), ...laterFiles(id).map(loadFile)]);
    const user = userEvent.setup();
    render(<Player lesson={lesson} />);
    await user.click(button("Start"));
    for (const [at, step] of lesson.steps.entries()) {
      if (step.kind === "show") {
        expect(ask()).toBe(step.title);
        for (const { panel, say } of step.beats) {
          if (panel?.p === "scene") expect(document.querySelector(".lesson-stage")!.childElementCount, `${panel.id} ${panel.at} draws nothing: ${say}`).toBeGreaterThan(0);
          await user.click(button("Continue"));
        }
        continue;
      }
      if (step.kind === "rest") { expect(ask()).toBe(step.title); await user.click(button("Continue: how it works")); continue; }
      if (step.kind === "build") { expect(ask()).toBe(step.parts?.[0]?.title ?? step.title); await user.click(button("Skip for now")); continue; }
      if (step.kind === "choice") await user.keyboard(String(optionOrder(lesson, at).indexOf(step.ok) + 1));
      else if (step.kind === "order") { for (const item of step.items) await user.click(button(new RegExp(item))); await user.click(button("Check my order")); }
      else if (step.kind === "number") { await user.type(screen.getByRole("textbox"), String(step.value)); await user.click(button("Check")); }
      else { (await screen.findByRole("combobox", { name: "Choose the page from a list" })).focus(); await user.keyboard("{Enter}"); await user.click(await screen.findByRole("option", { name: "Session problems" })); }
      expect(screen.getByText(step.kind === "choice" && step.guess ? "The result, and also your guess:" : "Yes, that is right."), step.ask).toBeTruthy();
      await user.click(button("Continue"));
    }
    expect(store.get().lessons[lesson.id]?.step).toBe("end");
  }, 60_000);

  const builds = lesson.steps.filter((s) => s.kind === "build");
  describe.runIf(builds.length)("the build", () => {
    let python: Python;
    beforeAll(async () => { python = await startPython(); }, 60_000);
    it.each(builds)(`the solution in ${id} passes every test, and the starter does not`, (step) => solves(python, step, dataOf(step)), 60_000);
    it.each(builds.filter((s) => s.parts))(`the parts in ${id} need the idea, and together they are the whole task`, (step) => fitsTogether(python, id, step, dataOf(step)), 60_000);
  });
}
