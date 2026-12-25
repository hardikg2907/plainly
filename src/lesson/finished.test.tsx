// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CHECKS } from "@/content/checks";
import { LESSONS } from "@/content/lessons";
import { questionOf } from "@/content/questions";
import { plain } from "@/lib/markup";
import * as store from "@/lib/store";
import { nextStep } from "@/progress/logic";
import LessonView from "@/views/lesson";
import { allPipes } from "./logic";
import { End } from "./end";
import { Player } from "./player";
import { loadAll } from "./load-all";

beforeAll(loadAll);
const lesson = LESSONS[0]!;
const question = questionOf(lesson.question);
const points = lesson.steps.flatMap((s) => (s.kind === "show" ? [{ keep: plain(s.keep), step: s.id }] : []));
const finished = (due: string, step = ""): store.Progress => ({
  ...store.empty(),
  started: "2026-12-22",
  lessons: { [lesson.id]: { step, done: "2026-12-22" } },
  due: { [question.id]: { day: due, gap: 0 } },
  marks: { [question.id]: [{ day: "2026-12-22", got: 2, of: 3, kind: "lesson", text: "my own words", cases: true }] },
});
const open = () => render(<LessonView id={lesson.id} />);
const heading = () => screen.queryByText(/You finished this lesson on 22 December/);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 11, 24, 21));
  // Like Chrome, which returns a promise.
  vi.stubGlobal("scrollTo", () => Promise.resolve());
  store.replaceAll(finished("2026-12-26"));
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });

describe("a finished lesson", () => {
  it("opens on what the reader has", () => {
    open();
    expect(heading()).toBeTruthy();
    expect(screen.getByRole("heading", { level: 2, name: lesson.title })).toBeTruthy();
    expect(screen.getByText("You got 2 of 3 cases right.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Practise this in an interview" }).getAttribute("href")).toBe(`/interview/${question.id}`);
    expect(document.querySelector('a[href^="/follow/"]')).toBeNull();
    expect(screen.getByRole("link", { name: `Next: ${LESSONS[1]!.title}` })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Continue where you stopped" })).toBeNull();
  });
  it("opens the player at a main point", async () => {
    const user = userEvent.setup();
    open();
    const point = points.at(-1)!;
    await user.click(screen.getByRole("button", { name: point.keep }));
    expect(heading()).toBeNull();
    expect(store.get().lessons[lesson.id]).toMatchObject({ step: point.step, done: "2026-12-22" });
  });
  it("stays finished after a replay that stops half way", async () => {
    const user = userEvent.setup();
    open();
    await user.click(screen.getByRole("button", { name: "Play the lesson again" }));
    expect(heading()).toBeNull();
    store.saveStep(lesson.id, lesson.steps[2]!.id);
    cleanup();
    open();
    expect(heading()).toBeTruthy();
    expect(screen.getByRole("button", { name: "Continue where you stopped" })).toBeTruthy();
    expect(store.get().due[question.id]!.day).toBe("2026-12-26");
    expect(store.get().marks[question.id]).toHaveLength(1);
  });
  it("hides what would give the cases away on the day the question is due", () => {
    store.replaceAll(finished("2026-12-24"));
    open();
    expect(screen.getByRole("link", { name: "Answer it now" })).toBeTruthy();
    expect(screen.getByRole("heading", { level: 2, name: question.text })).toBeTruthy();
    expect(screen.queryByRole("link", { name: "Practise this in an interview" })).toBeNull();
    // The main points are closed, because they give the cases away too.
    expect(screen.getByText("Show the lesson’s main points").closest("details")!.open).toBe(false);
    expect(screen.getByRole("button", { name: points[0]!.keep, hidden: true }).closest("details")).toBeTruthy();
  });
});

describe("the done screen", () => {
  const show = (picks: number[]) => {
    const text = "";
    store.replaceAll({ ...finished("2026-12-26"), drafts: { [`l-${question.id}`]: { day: "2026-12-24", stage: "done", text, set: 0, picks, at: 2 } } });
    render(<End lesson={lesson} onJump={() => {}} />);
  };
  const ok = CHECKS[question.id]!.slice(0, 3).map((c) => c.ok);
  const wrong = CHECKS[question.id]!.slice(0, 3).map((c) => (c.ok + 1) % c.options.length);
  it("says that the reader can use the ideas after two right cases, and leads to the interview", () => {
    show([ok[0]!, ok[1]!, wrong[2]!]);
    expect(screen.getByText(/^You can use these ideas/)).toBeTruthy();
    expect(screen.getByRole("link", { name: "Practise this in an interview" }).getAttribute("href")).toBe(`/interview/${question.id}`);
    expect(document.querySelector('a[href^="/follow/"]')).toBeNull();
    expect(screen.queryByText("Read the main points again")).toBeNull();
  });
  it("offers the main points after one right case", () => {
    show([ok[0]!, wrong[1]!, wrong[2]!]);
    expect(screen.queryByText(/^You can use these ideas/)).toBeNull();
    expect(screen.getByText(/^These ideas need one more look/)).toBeTruthy();
    expect(screen.getByText("Read the main points again")).toBeTruthy();
  });
});

describe("the lessons and the ending together", () => {
  it("starts an unfinished old lesson again, and keeps a finished one", () => {
    const old = store.clean({ v: 1, lessons: { rag: { step: 7, done: "2026-12-20", start: "" }, embed: { step: 9, done: null, start: "x" } } })!;
    expect(old.lessons).toEqual({ rag: { step: "", done: "2026-12-20" }, embed: { step: "", done: null } });
    expect(store.clean({ v: 1, lessons: { embed: { step: 3, done: null } } })!.lessons.embed!.step).toBe("map");
    expect(nextStep(old, "2026-12-24")).toMatchObject({ kind: "lesson", half: false, lesson: { id: LESSONS[0]!.id } });
  });
  it("draws every box of the lesson on the finished page", () => {
    for (const l of LESSONS) {
      const all = allPipes(l).flatMap((p) => p.show);
      // The search box is replaced by the two searches that it splits into.
      const missing = all.filter((n) => !allPipes(l).at(-1)!.show.includes(n) && !(n === "search" && all.includes("meaning")));
      expect(missing, l.id).toEqual([]);
    }
  });
  it("has no way back from the done screen, and no first screen in a replay", async () => {
    const user = userEvent.setup();
    store.saveStep(lesson.id, "end");
    store.saveDraft(`l-${question.id}`, { day: "2026-12-24", stage: "done", text: "", set: 0, picks: [0, 0, 0], at: 2 });
    render(<Player lesson={lesson} />);
    expect(screen.queryByRole("button", { name: "Back" })).toBeNull();
    await user.keyboard("{Backspace}{ArrowLeft}");
    expect(screen.getByText("Lesson finished")).toBeTruthy();
    cleanup();
    store.dropDraft(`l-${question.id}`);
    store.saveStep(lesson.id, lesson.steps[0]!.id);
    render(<Player lesson={lesson} />);
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Back" }).disabled).toBe(true);
  });
});
