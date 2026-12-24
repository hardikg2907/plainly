// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DRILLS } from "@/content/drills";
import { LESSONS } from "@/content/lessons";
import { PROJECTS } from "@/content/projects";
import { QUESTIONS } from "@/content/questions";
import * as store from "@/lib/store";
import type { Progress } from "@/lib/store";
import Check from "@/views/check";
import DayZero from "@/views/day-zero";
import Readiness from "@/views/readiness";
import Today from "@/views/today";
import { MAX_BYTES, readBackup } from "./backup";
import { answersOf, gainThisWeek, HIGHEST, history, nextStep, reachable, score, weekPlan } from "./logic";

const TODAY = "2026-12-24"; // A Thursday.
const at = (over: Partial<Progress>): Progress => ({ ...store.empty(), started: "2026-12-21", ...over });
const done = (...days: string[]) => Object.fromEntries(days.map((day, i) => [LESSONS[i]!.id, { step: 0, done: day, start: "" }]));
const mark = (day: string, got: number, kind: store.MarkKind, text = "") => ({ day, got, of: 4, kind, text });

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 11, 24, 21));
  vi.stubGlobal("scrollTo", () => {});
  location.hash = "";
  store.replaceAll(store.empty());
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });

describe("the next step", () => {
  const next = (over: Partial<Progress>) => nextStep(at(over), TODAY);
  it("welcomes a new visitor", () => expect(nextStep(store.empty(), TODAY)).toEqual({ kind: "welcome" }));
  it("puts a due question before a half-finished lesson", () => {
    const p = { lessons: { ...done("2026-12-22"), embed: { step: 3, done: null, start: "" } }, due: { rag: { day: TODAY, gap: 0 } } };
    expect(next(p)).toEqual({ kind: "check", ids: ["rag"] });
    expect(next({ ...p, due: { rag: { day: "2026-12-25", gap: 0 } } })).toMatchObject({ kind: "lesson", half: true, lesson: { id: "embed" } });
  });
  it("prefers a half-finished later lesson to an earlier untouched one", () => expect(next({ lessons: { hybrid: { step: 2, done: null, start: "" } } })).toMatchObject({ half: true, lesson: { id: "hybrid" } }));
  it("continues day 0, and then starts the first lesson", () => {
    expect(next({ day0: { rag: "", embed: "x" } })).toEqual({ kind: "day0", at: 2 });
    expect(next({ day0: Object.fromEntries(QUESTIONS.map((q) => [q.id, ""])) })).toMatchObject({ kind: "lesson", half: false, lesson: { id: "rag" } });
  });
  it("offers drills, then take-homes, then rest", () => {
    const lessons = done(...LESSONS.map(() => "2026-12-22"));
    expect(next({ lessons })).toMatchObject({ kind: "drill" });
    const drills = Object.fromEntries(DRILLS.map((d) => [d.id, TODAY]));
    expect(next({ lessons, drills })).toMatchObject({ kind: "project" });
    const projects = Object.fromEntries(PROJECTS.map((x) => [x.id, x.must.map((_, i) => i)]));
    expect(next({ lessons, drills, projects, due: { rag: { day: "2026-12-30", gap: 1 } } })).toEqual({ kind: "wait", day: "2026-12-30" });
  });
  it("ignores a due question that this site does not have", () => expect(next({ due: { ghost: { day: "2026-12-01", gap: 0 } } })).toMatchObject({ kind: "lesson" }));
});

describe("the week plan", () => {
  it("shows past days as they were, and fills the planned days ahead", () => {
    const p = at({ planDays: [1, 2, 4, 6], activeDays: ["2026-12-21"], lessons: done("2026-12-21"), due: { rag: { day: "2026-12-25", gap: 0 } } });
    const week = weekPlan(p, TODAY);
    expect(week.map((d) => d.state)).toEqual(["done", "missed", "free", "planned", "free", "planned", "free"]);
    expect(week[0]).toMatchObject({ day: "2026-12-21", items: [LESSONS[0]!.title] });
    expect(week[3]!.items).toEqual([LESSONS[1]!.title]);
    expect(week[5]!.items).toEqual(["1 question comes back", LESSONS[2]!.title]);
  });
  it("does not blame the reader for days before the start", () => expect(weekPlan(at({ started: TODAY, planDays: [1, 4] }), TODAY)[0]!.state).toBe("free"));
});

describe("the record", () => {
  const p = at({ day0: { rag: "guess" }, marks: { rag: [mark("2026-12-15", 0, "start", "guess"), mark("2026-12-15", 4, "lesson"), mark("2026-12-22", 3, "cold", "better")] } });
  it("moves only with counted answers", () => {
    expect(history(p)).toEqual([{ day: "2026-12-15", score: 0 }, { day: "2026-12-22", score: 8 }]);
    expect(gainThisWeek(p, TODAY)).toBe(8);
    expect(HIGHEST).toBe(50);
  });
  it("shows an unchanged day 0 answer once, and a changed one twice", () => {
    expect(answersOf(p, "rag").map((s) => s.kind)).toEqual(["start", "lesson", "cold"]);
    expect(answersOf({ ...p, day0: { rag: "other" } }, "rag")).toHaveLength(4);
  });
});

describe("day 0", () => {
  it("takes one key for “No idea yet”, goes back, continues after a reload, and ends at the first lesson", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<DayZero />);
    await user.keyboard("{Enter}");
    expect(store.get().day0).toEqual({ rag: "" });
    await user.type(screen.getByRole("textbox"), "numbers for text");
    await user.keyboard("{Enter}");
    expect(store.get().day0.embed).toBeUndefined();
    await user.click(screen.getByRole("button", { name: "Save answer" }));
    await user.click(screen.getByRole("button", { name: /Back/ }));
    expect(screen.getByRole<HTMLTextAreaElement>("textbox").value).toContain("numbers for text");
    unmount();
    render(<DayZero />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toContain(QUESTIONS[2]!.text);
    for (let i = 2; i < 10; i++) await user.click(screen.getByRole("button", { name: "No idea yet" }));
    await user.click(screen.getByRole("button", { name: "Monday" }));
    expect(store.get().planDays).toEqual([4, 6]);
    expect(screen.getByRole("link", { name: "Start the first lesson" }).getAttribute("href")).toBe("#/lesson/rag");
  });
  it("keeps the old answers after a lesson is done", () => {
    store.replaceAll(at({ lessons: done(TODAY) }));
    render(<DayZero />);
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Study days");
  });
});

describe("the check", () => {
  const answer = async (user: ReturnType<typeof userEvent.setup>, ticks: number, save: string) => {
    await user.type(screen.getByRole("textbox"), "my answer");
    await user.click(screen.getByRole("button", { name: "Compare with a strong answer" }));
    for (const box of screen.getAllByRole("checkbox").slice(0, ticks)) await user.click(box);
    await user.click(screen.getByRole("button", { name: save }));
  };
  it("saves due answers one by one, and shows the change that the store recorded", async () => {
    const user = userEvent.setup();
    const due = { day: TODAY, gap: 0 };
    store.replaceAll(at({ lessons: done("2026-12-22", "2026-12-22"), due: { rag: due, embed: due }, marks: { rag: [mark("2026-12-22", 0, "start")], embed: [mark("2026-12-22", 2, "start")] } }));
    render(<Check />);
    await answer(user, 4, "Save my result");
    expect(screen.getByText("Up 10")).toBeTruthy();
    expect(screen.getByText(/comes back on Tuesday/)).toBeTruthy();
    expect(store.get().marks.rag).toHaveLength(2);
    await user.click(screen.getByRole("button", { name: "Next question (1 left)" }));
    await answer(user, 1, "Save my result");
    expect(screen.queryByText(/^Up/)).toBeNull();
    expect(screen.getByText(/comes back tomorrow/)).toBeTruthy();
    expect(store.readiness(store.get(), QUESTIONS.map((q) => q.id))).toBe(13);
  });
  it("says that early practice does not count, and records no answer", async () => {
    const user = userEvent.setup();
    const due = { rag: { day: "2026-12-26", gap: 0 } };
    store.replaceAll(at({ lessons: done(TODAY), due }));
    render(<Check />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Nothing is due today");
    expect(screen.getByText(/It does not change your score/)).toBeTruthy();
    await user.click(screen.getByRole("button", { name: /^Practise/ }));
    await answer(user, 4, "Finish practice");
    expect(screen.getByText(/This was practice, so your readiness stays at 0/)).toBeTruthy();
    expect(store.get().marks).toEqual({});
    expect(store.get().due).toEqual(due);
  });
});

describe("import", () => {
  const file = (text: string) => new File([text], "p.json", { type: "application/json" });
  it("refuses files that are too large, broken or not from Plainly", async () => {
    for (const bad of ["{", "[]", "null", '{"v":2}', "x".repeat(MAX_BYTES + 1)]) expect((await readBackup(file(bad))).ok).toBe(false);
  });
  it("asks before it replaces anything, and keeps the pages working with odd data", async () => {
    const user = userEvent.setup();
    store.replaceAll(at({ day0: { rag: "mine" } }));
    render(<Readiness />);
    const input = screen.getByLabelText("Progress file");
    await user.upload(input, file("nope"));
    expect(await screen.findByText(/can’t be read/)).toBeTruthy();
    const odd = { v: 1, started: TODAY, lessons: done(TODAY), due: { ghost: { day: "2026-12-01", gap: 0 } }, marks: { ghost: [mark(TODAY, 1, "cold")], rag: [] } };
    await user.upload(input, file(JSON.stringify(odd)));
    await user.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Keep what I have" }));
    expect(store.get().day0).toEqual({ rag: "mine" });
    await user.upload(input, file(JSON.stringify(odd)));
    await user.click(await screen.findByRole("button", { name: "Replace it" }));
    expect(store.get().day0).toEqual({});
    cleanup();
    render(<><Today /><Check /></>);
    expect(screen.getByRole("link", { name: "Start the lesson" })).toBeTruthy();
  });
  it("starts over only after a yes", async () => {
    const user = userEvent.setup();
    store.replaceAll(at({}));
    render(<Readiness />);
    await user.click(screen.getByRole("button", { name: "Start over" }));
    expect(store.get().started).not.toBeNull();
    await user.click(await screen.findByRole("button", { name: "Delete and start over" }));
    expect(store.get()).toEqual(store.empty());
  });
  it("warns when the browser did not save", async () => {
    render(<Readiness />);
    const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("full"); });
    act(() => store.setPlanDays([1]));
    await waitFor(() => expect(screen.getByRole("alert").textContent).toContain("did not save"));
    spy.mockRestore();
  });
});

describe("the score within reach", () => {
  it("uses the newest answer of each question, and the score itself does not", () => {
    const p = at({ marks: { rag: [mark(TODAY, 1, "start"), mark(TODAY, 4, "lesson")], embed: [mark(TODAY, 0, "start"), mark(TODAY, 2, "lesson")] } });
    expect(score(p)).toBe(3);
    expect(reachable(p)).toBe(15);
    expect(reachable(store.empty())).toBe(0);
  });
});
