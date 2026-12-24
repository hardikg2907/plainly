// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CHECKS } from "@/content/checks";
import { LESSONS } from "@/content/lessons";
import { questionOf } from "@/content/questions";
import { plain } from "@/lib/markup";
import * as store from "@/lib/store";
import LessonView from "@/views/lesson";
import { End } from "./end";

const lesson = LESSONS[0]!;
const question = questionOf(lesson.question);
const points = lesson.steps.flatMap((s, i) => (s.keep ? [{ keep: plain(s.keep), step: i + 1 }] : []));
const finished = (due: string, step = 0): store.Progress => ({
  ...store.empty(),
  started: "2026-12-22",
  lessons: { [lesson.id]: { step, done: "2026-12-22", start: "" } },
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
    expect(screen.getByRole("heading", { name: question.text })).toBeTruthy();
    expect(screen.getByText("my own words")).toBeTruthy();
    expect(screen.getByText("You got 2 of 3 cases right.")).toBeTruthy();
    expect(screen.getByText("A strong answer")).toBeTruthy();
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
    store.saveStep(lesson.id, 3);
    cleanup();
    open();
    expect(heading()).toBeTruthy();
    expect(screen.getByRole("button", { name: "Continue where you stopped" })).toBeTruthy();
    expect(store.get().due[question.id]!.day).toBe("2026-12-26");
    expect(store.get().marks[question.id]).toHaveLength(1);
  });
  it("hides the strong answer on the day the question is due", () => {
    store.replaceAll(finished("2026-12-24"));
    open();
    expect(screen.getByRole("link", { name: "Answer it now" })).toBeTruthy();
    expect(screen.getByText("my own words")).toBeTruthy();
    expect(screen.queryByText("A strong answer")).toBeNull();
    // The main points are closed, because they give the cases away too.
    expect(screen.getByText("Show the lesson’s main points").closest("details")!.open).toBe(false);
    expect(screen.getByRole("button", { name: points[0]!.keep, hidden: true }).closest("details")).toBeTruthy();
    expect(screen.getByText(/The strong answer is hidden today/)).toBeTruthy();
  });
});

describe("the done screen", () => {
  const show = (picks: number[]) => {
    const text = "";
    store.replaceAll({ ...finished("2026-12-26"), drafts: { [`l-${question.id}`]: { day: "2026-12-24", stage: "done", text, set: 0, picks, at: 2 } } });
    render(<End lesson={lesson} />);
  };
  const ok = CHECKS[question.id]!.slice(0, 3).map((c) => c.ok);
  const wrong = CHECKS[question.id]!.slice(0, 3).map((c) => (c.ok + 1) % c.options.length);
  it("says that the reader can answer after two right cases", () => {
    show([ok[0]!, ok[1]!, wrong[2]!]);
    expect(screen.getByText(/You can now answer a new interview question/)).toBeTruthy();
    expect(screen.queryByText("Read the main points again")).toBeNull();
  });
  it("offers the main points after one right case", () => {
    show([ok[0]!, wrong[1]!, wrong[2]!]);
    expect(screen.queryByText(/You can now answer/)).toBeNull();
    expect(screen.getByText("These ideas need one more look.")).toBeTruthy();
    expect(screen.getByText("Read the main points again")).toBeTruthy();
  });
});
