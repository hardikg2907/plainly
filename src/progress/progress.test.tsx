// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CHECKS } from "@/content/checks";
import { DRILLS } from "@/content/drills";
import { LESSONS } from "@/content/lessons";
import { PROJECTS } from "@/content/projects";
import { QUESTIONS } from "@/content/questions";
import { plain } from "@/lib/markup";
import * as store from "@/lib/store";
import type { Progress } from "@/lib/store";
import Check from "@/views/check";
import OldStart from "@/views/old-start";
import Readiness from "@/views/readiness";
import Today from "@/views/today";
import { Welcome } from "@/views/welcome";
import { MAX_BYTES, readBackup } from "./backup";
import { answersOf, gainThisWeek, HIGHEST, history, nextRaise, nextStep, reachWith, score, stateOf, weekPlan } from "./logic";

const TODAY = "2026-12-24"; // A Thursday.
const at = (over: Partial<Progress>): Progress => ({ ...store.empty(), started: "2026-12-21", ...over });
const done = (...days: string[]) => Object.fromEntries(days.map((day, i) => [LESSONS[i]!.id, { step: 0, done: day, start: "" }]));
const mark = (day: string, got: number, kind: store.MarkKind, text = "") => ({ day, got, of: 3, kind, text, cases: true as const });

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 11, 24, 21));
  vi.stubGlobal("scrollTo", () => {});
  location.hash = "";
  store.replaceAll(store.empty());
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });

describe("the next step", () => {
  const next = (over: Partial<Progress>) => nextStep(at({ activeDays: ["2026-12-21"], ...over }), TODAY);
  it("welcomes a new visitor", () => expect(nextStep(store.empty(), TODAY)).toEqual({ kind: "welcome" }));
  it("puts a due question before a half-finished lesson", () => {
    const p = { lessons: { ...done("2026-12-22"), embed: { step: 3, done: null, start: "" } }, due: { rag: { day: TODAY, gap: 0 } } };
    expect(next(p)).toEqual({ kind: "check", ids: ["rag"] });
    expect(next({ ...p, due: { rag: { day: "2026-12-25", gap: 0 } } })).toMatchObject({ kind: "lesson", half: true, lesson: { id: "embed" } });
  });
  it("prefers a half-finished later lesson to an earlier untouched one", () => expect(next({ lessons: { hybrid: { step: 2, done: null, start: "" } } })).toMatchObject({ half: true, lesson: { id: "hybrid" } }));
  it("welcomes someone who saved nothing but study days or old starting answers", () => {
    expect(nextStep(store.clean({ v: 1, started: "2026-12-01", day0: { rag: "guess" }, planDays: [2] })!, TODAY)).toEqual({ kind: "welcome" });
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
  const p = at({ started: "2026-12-14", marks: { rag: [mark("2026-12-22", 3, "cold", "better"), mark("2026-12-15", 3, "lesson", "first")] } });
  it("moves only with answers from a return day, and starts at 0", () => {
    expect(score({ ...p, marks: { rag: [mark(TODAY, 3, "lesson")] } })).toBe(0);
    const s = Math.round(100 / QUESTIONS.length);
    expect(history(p, TODAY)).toEqual([{ day: "2026-12-14", score: 0 }, { day: "2026-12-22", score: s }, { day: TODAY, score: s }]);
    expect(gainThisWeek(p, TODAY)).toBe(Math.round(100 / QUESTIONS.length));
    expect(HIGHEST).toBe(Math.round((100 * QUESTIONS.filter((q) => q.parts.length).length) / QUESTIONS.length));
  });
  it("lists the answer from the lesson first", () => expect(answersOf(p, "rag").map((s) => s.text)).toEqual(["first", "better"]));
  it("moves a question from new to learned to remembered", () => {
    expect(stateOf(at({}), "rag")).toBe("new");
    expect(stateOf(at({ lessons: done(TODAY) }), "rag")).toBe("learned");
    expect(stateOf(at({ marks: { rag: [mark(TODAY, 2, "cold")] } }), "rag")).toBe("learned");
    expect(stateOf(p, "rag")).toBe("remembered");
    expect(stateOf(at({}), QUESTIONS.find((q) => !q.parts.length)!.id)).toBe("unwritten");
  });
  it("names the next thing that raises the score", () => {
    expect(nextRaise(at({}), TODAY)).toMatchObject({ kind: "lesson", lesson: { id: LESSONS[0]!.id } });
    expect(nextRaise(at({ due: { rag: { day: "2026-12-26", gap: 0 } } }), TODAY)).toEqual({ kind: "wait", day: "2026-12-26", ids: ["rag"] });
    expect(nextRaise(at({ due: { rag: { day: TODAY, gap: 0 } } }), TODAY)).toEqual({ kind: "due", ids: ["rag"] });
  });
});

describe("the first visit", () => {
  it("has one button that opens the first lesson, and asks for nothing", () => {
    render(<Welcome />);
    expect(screen.getByRole("link", { name: "Start the first lesson" }).getAttribute("href")).toBe(`#/lesson/${LESSONS[0]!.id}`);
    expect(screen.queryByRole("textbox")).toBeNull();
  });
  it("sends the old starting page to Today", () => {
    location.hash = "#/start";
    render(<OldStart />);
    expect(location.hash).toBe("#/");
  });
});

describe("Today after a lesson", () => {
  it("says what is new once, and keeps the count", () => {
    localStorage.removeItem("plainly.seen");
    store.replaceAll(at({ lessons: done(TODAY) }));
    render(<Today />);
    const total = LESSONS.filter((l) => l.chapter === LESSONS[0]!.chapter).length;
    expect(screen.getByText(`You have finished 1 of ${total} lessons in this chapter.`)).toBeTruthy();
    expect(screen.getByText("New question:")).toBeTruthy();
    cleanup();
    render(<Today />);
    expect(screen.queryByText("New question:")).toBeNull();
  });
  it("changes study days in a dialog", async () => {
    const user = userEvent.setup();
    store.replaceAll(at({ lessons: done(TODAY) }));
    render(<Today />);
    await user.click(screen.getByRole("button", { name: "Change study days" }));
    await user.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Monday" }));
    expect(store.get().planDays).toEqual([4, 6]);
    await user.click(screen.getByRole("button", { name: "Done" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

// Only one question has cases in this branch, so a second one borrows them.
CHECKS.embed = CHECKS.rag!.map((c) => ({ ...c, id: c.id.replace("rag", "embed") }));

describe("the check", () => {
  type User = ReturnType<typeof userEvent.setup>;
  /** Answers one set of three cases, the first `right` of them correctly. */
  const answer = async (user: User, right: number, set: number) => {
    for (const [i, c] of CHECKS.rag!.slice(3 * set, 3 * set + 3).entries()) {
      const option = c.options[i < right ? c.ok : (c.ok + 1) % c.options.length]!;
      await user.click(screen.getByRole("button", { name: plain(option.text) }));
      await user.click(screen.getByRole("button", { name: i < 2 ? "Next case" : "See the result" }));
    }
  };
  const skip = (user: User) => user.click(screen.getByRole("button", { name: "Skip to the three cases" }));
  const due = { day: TODAY, gap: 0 };

  it("hides the outline until asked, and takes an answer said out loud", async () => {
    const user = userEvent.setup();
    store.replaceAll(at({ lessons: done("2026-12-22"), due: { rag: due } }));
    render(<Check />);
    const part = QUESTIONS[0]!.parts[0]!.name;
    expect(screen.queryByText(part)).toBeNull();
    await user.click(screen.getByRole("button", { name: "Show the outline" }));
    expect(screen.getByText(part)).toBeTruthy();
    await skip(user);
    await answer(user, 1, 1);
    expect(store.get().marks.rag).toEqual([mark(TODAY, 1, "cold")]);
  });
  it("saves due answers one by one, and shows the change that the store recorded", async () => {
    const user = userEvent.setup();
    store.replaceAll(at({ lessons: done("2026-12-22", "2026-12-22"), due: { rag: due, embed: due } }));
    render(<Check />);
    await user.type(screen.getByRole("textbox"), "my answer");
    await user.click(screen.getByRole("button", { name: "Next: three cases" }));
    await answer(user, 3, 1);
    expect(screen.getByText(`Up ${Math.round(100 / QUESTIONS.length)}`)).toBeTruthy();
    expect(screen.getByText(/comes back on Tuesday/)).toBeTruthy();
    expect(store.get().marks.rag).toEqual([mark(TODAY, 3, "cold", "my answer")]);
    await user.click(screen.getByRole("button", { name: "Next question (1 left)" }));
    await skip(user);
    await answer(user, 1, 1);
    expect(screen.getByText(`Up ${Math.round(400 / 3 / QUESTIONS.length) - Math.round(100 / QUESTIONS.length)}`)).toBeTruthy();
    expect(screen.getByText(/comes back tomorrow/)).toBeTruthy();
    expect(store.readiness(store.get(), QUESTIONS.map((q) => q.id))).toBe(Math.round(400 / 3 / QUESTIONS.length));
  });
  it("gives no second try after a reload, and keeps the words", async () => {
    const user = userEvent.setup();
    store.replaceAll(at({ lessons: done("2026-12-22"), due: { rag: due } }));
    render(<Check />);
    await user.type(screen.getByRole("textbox"), "half a thought");
    cleanup();
    render(<Check />);
    expect(screen.getByRole<HTMLTextAreaElement>("textbox").value).toBe("half a thought");
    await user.click(screen.getByRole("button", { name: "Next: three cases" }));
    const first = CHECKS.rag![3]!;
    await user.click(screen.getByRole("button", { name: plain(first.options[first.ok]!.text) }));
    cleanup();
    render(<Check />);
    expect(screen.getByText("✓ Yes, that is right.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: plain(first.options[first.ok]!.text) })).toBeNull();
    expect(store.get().marks).toEqual({});
  });
  it("says that early practice does not count, and records no answer", async () => {
    const user = userEvent.setup();
    const later = { rag: { day: "2026-12-26", gap: 0 } };
    store.replaceAll(at({ lessons: done(TODAY), due: later }));
    render(<Check />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Nothing is due today");
    expect(screen.getByText(/It does not change your score/)).toBeTruthy();
    await user.click(screen.getByRole("button", { name: /^Practise/ }));
    await skip(user);
    await answer(user, 3, 0);
    expect(screen.getByText(/This was practice, so your readiness stays at 0/)).toBeTruthy();
    expect(store.get().marks).toEqual({});
    expect(store.get().due).toEqual(later);
  });
});

describe("import", () => {
  const file = (text: string) => new File([text], "p.json", { type: "application/json" });
  it("refuses files that are too large, broken or not from Plainly", async () => {
    for (const bad of ["{", "[]", "null", '{"v":2}', "x".repeat(MAX_BYTES + 1)]) expect((await readBackup(file(bad))).ok).toBe(false);
  });
  it("asks before it replaces anything, and keeps the pages working with odd data", async () => {
    const user = userEvent.setup();
    store.replaceAll(at({ drills: { mine: TODAY } }));
    render(<Readiness />);
    const input = screen.getByLabelText("Progress file");
    await user.upload(input, file("nope"));
    expect(await screen.findByText(/can’t be read/)).toBeTruthy();
    const odd = { v: 1, started: TODAY, lessons: done(TODAY), due: { ghost: { day: "2026-12-01", gap: 0 } }, marks: { ghost: [mark(TODAY, 1, "cold")], rag: [] } };
    await user.upload(input, file(JSON.stringify(odd)));
    await user.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Keep what I have" }));
    expect(store.get().drills).toEqual({ mine: TODAY });
    await user.upload(input, file(JSON.stringify(odd)));
    await user.click(await screen.findByRole("button", { name: "Replace it" }));
    expect(store.get().drills).toEqual({});
    cleanup();
    render(<><Today /><Check /></>);
    expect(screen.getByRole("link", { name: "Start the lesson" })).toBeTruthy();
  });
  it("loads a file from before the starting questions were removed", async () => {
    const old = { v: 1, started: TODAY, day0: { rag: "guess" }, lessons: done(TODAY), marks: { rag: [{ day: TODAY, got: 1, of: 4, kind: "start", text: "" }, { day: TODAY, got: 4, of: 4, kind: "cold", text: "" }] } };
    const read = await readBackup(file(JSON.stringify(old)));
    expect(read.ok && read.data.marks.rag).toEqual([{ day: TODAY, got: 4, of: 4, kind: "cold", text: "" }]);
    // Marks that the reader gave with ticks stay as a record, and never count for the score.
    expect(read.ok && score(read.data)).toBe(0);
    expect(read.ok && stateOf(read.data, "rag")).toBe("learned");
    expect(read.ok && "day0" in read.data).toBe(false);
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
  it("counts the newest answer of the questions that come back, and no others", () => {
    const p = at({ marks: { rag: [mark(TODAY, 3, "lesson")], embed: [mark(TODAY, 2, "lesson")] } });
    expect(score(p)).toBe(0);
    expect(reachWith(p, ["rag"])).toBe(Math.round(100 / QUESTIONS.length));
    expect(reachWith(p, ["rag", "embed"])).toBe(Math.round(200 / QUESTIONS.length));
    expect(reachWith(store.empty(), ["rag"])).toBe(Math.round(100 / QUESTIONS.length));
  });
  it("is said in one sentence on Today", () => {
    store.replaceAll(at({ activeDays: ["2026-12-22"], lessons: done("2026-12-22"), marks: { rag: [mark("2026-12-22", 3, "lesson")] }, due: { rag: { day: "2026-12-26", gap: 0 } } }));
    render(<Today />);
    expect(screen.getByText(/1 question comes back on Saturday/).textContent).toBe(`1 question comes back on Saturday. Answer all its cases right, and you reach ${Math.round(100 / QUESTIONS.length)}.`);
  });
});
