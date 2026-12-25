// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Suspense } from "react";
import { beforeAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CHECKS } from "@/content/checks";
import { DRILLS } from "@/content/drills";
import { drillsOf } from "@/drills/logic";
import { CHAPTERS, LESSONS } from "@/content/lessons";
import { PROJECTS } from "@/content/projects";
import { PLANNED } from "@/content/planned";
import { QUESTIONS } from "@/content/questions";
import { Notices } from "@/components/notices";
import { dayKey } from "@/lib/dates";
import { plain } from "@/lib/markup";
import * as store from "@/lib/store";
import type { Progress } from "@/lib/store";
import Check from "@/views/check";
import Course, { prepare } from "@/views/home";
import LessonView from "@/views/lesson";
import ProgressPage from "@/views/progress";
import { MAX_BYTES, readBackup } from "./backup";
import { Panels } from "@/frame/panels";
import { SideMenu } from "@/frame/side-menu";
import { answersOf, finished, nextStep, remembered, rememberedLine, stateOf, week } from "./logic";
import { loadAll } from "@/lesson/load-all";
import { nameAt, partsOf } from "@/lesson/place";

// These tests leave a result faster than a person can read it. seen.test.tsx covers the wait.
vi.mock("@/lesson/seen", async (real) => ({ ...(await real<typeof import("@/lesson/seen")>()), seen: () => true }));

beforeAll(loadAll);
const TODAY = "2026-12-24"; // A Thursday.
const at = (over: Partial<Progress>): Progress => ({ ...store.empty(), started: "2026-12-21", ...over });
const done = (...days: string[]) => Object.fromEntries(days.map((day, i) => [LESSONS[i]!.id, { step: "", done: day }]));
const mark = (day: string, got: number, kind: store.MarkKind, text = "") => ({ day, got, of: 3, kind, text, cases: true as const });

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 11, 24, 21));
  vi.stubGlobal("scrollTo", () => {});
  history.replaceState(null, "", "/");
  store.replaceAll(store.empty());
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });

describe("the next step", () => {
  const next = (over: Partial<Progress>) => nextStep(at({ activeDays: ["2026-12-21"], ...over }), TODAY);
  it("welcomes a new visitor", () => expect(nextStep(store.empty(), TODAY)).toEqual({ kind: "welcome" }));
  it("is the half-finished lesson, and a due question only when all lessons are finished", () => {
    const due = { rag: { day: TODAY, gap: 0 } };
    expect(next({ lessons: { ...done("2026-12-22"), embed: { step: "map", done: null } }, due })).toMatchObject({ kind: "lesson", half: true, lesson: { id: "embed" } });
    expect(next({ lessons: done(...LESSONS.map(() => "2026-12-22")), due })).toEqual({ kind: "check", ids: ["rag"] });
  });
  it("prefers a half-finished later lesson to an earlier untouched one", () => expect(next({ lessons: { hybrid: { step: "alike-ask", done: null } } })).toMatchObject({ half: true, lesson: { id: "hybrid" } }));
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

describe("the week", () => {
  const p = at({ planDays: [1, 4], activeDays: ["2026-12-21"], due: { rag: { day: "2026-12-25", gap: 0 }, embed: { day: "2026-12-26", gap: 0 }, chunk: { day: "2026-12-20", gap: 0 } } });
  it("puts each due question on its real day, also when that is not a study day", () => {
    const days = week(p, TODAY);
    expect(days.map((d) => d.due)).toEqual([0, 0, 0, 1, 1, 1, 0]);
    expect(days[4]).toEqual({ day: "2026-12-25", done: false, planned: false, due: 1 });
    expect(days.map((d) => d.done)).toEqual([true, false, false, false, false, false, false]);
  });
  it("shows it on the page, and never calls such a day free", () => {
    store.replaceAll({ ...p, lessons: done("2026-12-21") });
    render(<Course id="" />);
    expect(screen.getByText("Friday: 1 question comes back")).toBeTruthy();
    expect(screen.getByText("Saturday: 1 question comes back")).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/free day/i);
  });
});

describe("the two counts", () => {
  const p = at({ started: "2026-12-14", lessons: done("2026-12-15", "2026-12-15"), marks: { rag: [mark("2026-12-22", 3, "cold", "better"), mark("2026-12-15", 3, "lesson", "first")] } });
  it("count finished lessons, and questions that were all right on the newest return day", () => {
    expect(finished(p)).toEqual({ n: 2, of: LESSONS.length });
    expect(remembered(p)).toBe(1);
    expect(remembered({ ...p, marks: { rag: [mark(TODAY, 3, "lesson")] } })).toBe(0);
    expect(remembered({ ...p, marks: { rag: [...p.marks.rag!, mark(TODAY, 2, "cold")] } })).toBe(0);
  });
  it("the line holds only days that happened, and falls when a question goes wrong", () => {
    expect(rememberedLine(p, TODAY)).toEqual([{ day: "2026-12-14", n: 0 }, { day: "2026-12-22", n: 1 }, { day: TODAY, n: 1 }]);
    expect(rememberedLine({ ...p, marks: { rag: [...p.marks.rag!, mark("2026-12-23", 1, "cold")] } }, TODAY).map((x) => x.n)).toEqual([0, 1, 0, 0]);
    expect(rememberedLine(at({ lessons: done(TODAY), marks: { rag: [mark(TODAY, 3, "lesson")] } }), TODAY)).toEqual([]);
  });
  it("the Progress page says that a half-finished lesson is started", () => {
    store.replaceAll(at({ lessons: { rag: { step: "page", done: null } } }));
    render(<ProgressPage />);
    expect(screen.getAllByText("Lesson started")).toHaveLength(1);
    expect(screen.getAllByText("Not started")).toHaveLength(LESSONS.length - 1);
  });
  it("lists the answer from the lesson first", () => expect(answersOf(p, "rag").map((s) => s.text)).toEqual(["first", "better"]));
  it("moves a question from new to started to learned to remembered", () => {
    expect(stateOf(at({}), "rag")).toBe("new");
    expect(stateOf(at({ lessons: { rag: { step: "page", done: null } } }), "rag")).toBe("started");
    expect(stateOf(at({ lessons: done(TODAY) }), LESSONS[0]!.question)).toBe("learned");
    expect(stateOf(at({ marks: { rag: [mark(TODAY, 2, "cold")] } }), "rag")).toBe("learned");
    expect(stateOf(p, "rag")).toBe("remembered");
    expect(stateOf(at({}), "json")).toBe("unwritten");
  });
  it("read progress that was saved before this look, and lose nothing", () => {
    // Written by the version with the score from 0 to 100.
    const saved = JSON.stringify({ v: 1, started: "2026-12-10", planDays: [1, 4, 6], activeDays: ["2026-12-10", "2026-12-13", "2026-12-22"], lessons: { model: { step: 0, done: "2026-12-10" }, rag: { step: 0, done: "2026-12-13" }, embed: { step: 4, done: null } }, marks: { model: [{ day: "2026-12-10", got: 2, of: 3, kind: "lesson", text: "first", cases: true }, { day: "2026-12-12", got: 3, of: 3, kind: "cold", text: "again", cases: true }], rag: [{ day: "2026-12-13", got: 3, of: 3, kind: "lesson", text: "", cases: true }, { day: "2026-12-15", got: 4, of: 4, kind: "cold", text: "ticked" }] }, due: { model: { day: "2026-12-29", gap: 1 }, rag: { day: "2026-12-24", gap: 0 } }, drills: { "two-models": "2026-12-22" }, projects: { "help-centre": [0, 2] }, drafts: {} });
    const p = store.clean(JSON.parse(saved))!;
    // An old number of a step becomes the name of the part where the reader was.
    expect(p).toEqual({ ...JSON.parse(saved), lessons: { model: { step: "", done: "2026-12-10" }, rag: { step: "", done: "2026-12-13" }, embed: { step: "map", done: null } }, plans: [], drillDays: {}, rounds: {}, builds: {}, gaps: {} });
    expect([finished(p).n, remembered(p)]).toEqual([2, 1]);
    localStorage.setItem("plainly.seen", JSON.stringify({ lessons: ["model"], score: 9 }));
    store.replaceAll(p);
    render(<Course id="" />);
    expect(screen.getByRole("link", { name: "Continue" }).getAttribute("href")).toBe("/lesson/embed");
    expect(screen.getByRole("link", { name: "Answer, 2 min" })).toBeTruthy();
    expect(JSON.parse(localStorage.getItem("plainly.seen")!)).toEqual({ finished: 2, remembered: 1, lessons: ["model", "rag"] });
  });
});

describe("the course page", () => {
  it("shows a first visitor every lesson, the total time and one way to start", () => {
    render(<Course id="" />);
    expect(screen.getByRole("link", { name: "Start the first lesson" }).getAttribute("href")).toBe(`/lesson/${LESSONS[0]!.id}`);
    for (const l of LESSONS) expect(screen.getByText(l.title)).toBeTruthy();
    expect(screen.getByText(`${LESSONS.length} lessons, about ${5 * Math.round(LESSONS.reduce((sum, l) => sum + l.minutes, 0) / 5)} minutes`)).toBeTruthy();
    expect(screen.queryByRole("textbox")).toBeNull();
  });
  it("shows the same place as the lesson itself, for every saved step and every stage of the ending", () => {
    for (const l of LESSONS) {
      const taught = l.steps.length;
      const states = [...l.steps.map((_, i) => ({ step: nameAt(l, i + 1), draft: undefined })), ...([["write", []], ["compare", []], ["cases", []], ["cases", [0, 0]]] as const).map(([stage, picks]) => ({ step: nameAt(l, taught + 1), draft: { day: TODAY, stage, text: "", set: 0, picks: [...picks], at: picks.length ? 1 : 0 } }))];
      for (const { step, draft } of states) {
        const saved = at({ lessons: { [l.id]: { step, done: null } }, drafts: draft ? { [`l-${l.question}`]: draft } : {} });
        store.replaceAll(saved);
        render(<Course id="" />);
        const hero = screen.getByRole("link", { name: "Continue" }).parentElement!;
        const said = new RegExp(`Part (\\d+ of ${partsOf(l).length})`).exec(hero.textContent!)![1]!, width = parseFloat(hero.querySelector<HTMLElement>("[style]")!.style.width);
        cleanup();
        render(<LessonView id={l.id} />);
        const bar = screen.getByRole("progressbar", { name: "Lesson progress" });
        expect(bar.getAttribute("aria-valuetext"), `${l.id} ${step}`).toMatch(new RegExp(`^Part ${said}(, |$)`));
        expect(bar.parentElement!.querySelector("p[aria-hidden]")!.textContent).toBe(said);
        const shares = [...bar.parentElement!.querySelectorAll<HTMLElement>("[style*=scaleX]")].map((x) => Number(/[\d.]+/.exec(x.style.transform)![0]));
        expect(width).toBeCloseTo((100 * shares.reduce((a, b) => a + b)) / shares.length, 3);
        cleanup();
      }
    }
    // It opens every step of every lesson, so it takes longer with each new lesson.
  }, 60_000);
  it("marks the place of the reader, and sends a due row to its question", () => {
    store.replaceAll(at({ lessons: done("2026-12-22"), due: { [LESSONS[0]!.question]: { day: TODAY, gap: 0 } } }));
    render(<Course id="" />);
    const rows = within(screen.getByRole("region", { name: "Lessons" })).getAllByRole("link");
    expect(rows[0]!.getAttribute("href")).toBe("/check");
    expect(rows[1]!.getAttribute("aria-current")).toBe("step");
    expect(rows[1]!.textContent).toContain("You are here");
  });
  it.each(CHAPTERS.filter((c) => !c.ready).map((c) => c.id))("says that the chapter %s is planned, and leads nowhere else", async (id) => {
    await prepare(id);
    render(<Suspense><Course id={id} /></Suspense>);
    expect(await screen.findByText("This chapter is planned")).toBeTruthy();
    for (const l of PLANNED[id]!.lessons) { expect(screen.getByText(l.title)).toBeTruthy(); expect(screen.getByText(l.question)).toBeTruthy(); }
    expect(within(screen.getByRole("main")).getAllByRole("link")).toHaveLength(1);
  });
});

describe("the side menu", () => {
  it("lists every chapter, counts what is ready in Practice and marks the page", () => {
    store.replaceAll(at({ lessons: done("2026-12-22", "2026-12-22", "2026-12-23") }));
    render(<SideMenu path="/drills/two-models" />);
    for (const c of CHAPTERS) expect(screen.getByRole("link", { name: (name) => name.startsWith(c.title) }).getAttribute("href")).toBe(`/chapter/${c.id}`);
    const known = LESSONS.slice(0, 3).map((l) => l.id);
    // The rounds and the drills for talking and design stand in the interview section, so they do not count here.
    expect(screen.getByRole("link", { name: /^Practice/ }).textContent).toContain(`${drillsOf("practice").filter((d) => known.includes(d.lesson)).length} ready for you`);
    expect(screen.getByRole("link", { name: /^Practice/ }).getAttribute("aria-current")).toBe("page");
  });
  it("marks the course for the check, because the way back leads there", () => {
    render(<SideMenu path="/check" />);
    expect(screen.getByRole("link", { name: "Course" }).getAttribute("aria-current")).toBe("page");
  });
  it("changes study days in a dialog", async () => {
    const user = userEvent.setup();
    render(<><SideMenu path="/" /><Panels path="/" /></>);
    await user.click(screen.getByRole("button", { name: "Settings" }));
    await user.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Monday" }));
    expect(store.get().planDays).toEqual([4, 6]);
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
});

describe("the check", () => {
  type User = ReturnType<typeof userEvent.setup>;
  /** Answers one set of three cases, the first `right` of them correctly. */
  const answer = async (user: User, right: number, set: number, id = "rag") => {
    for (const [i, c] of CHECKS[id]!.slice(3 * set, 3 * set + 3).entries()) {
      const option = c.options[i < right ? c.ok : (c.ok + 1) % c.options.length]!;
      await user.click(screen.getByRole("button", { name: plain(option.text) }));
      await user.click(screen.getByRole("button", { name: i < 2 ? "Next case" : "See the result" }));
    }
  };
  const skip = (user: User) => user.click(screen.getByRole("button", { name: "Go to the three cases" }));
  const due = { day: TODAY, gap: 0 };

  it("hides the outline until asked, and takes an answer said out loud", async () => {
    const user = userEvent.setup();
    store.replaceAll(at({ lessons: done("2026-12-22"), due: { rag: due } }));
    render(<Check />);
    const part = QUESTIONS.find((q) => q.id === "rag")!.parts[0]!.name;
    expect(screen.queryByText(part)).toBeNull();
    await user.click(screen.getByRole("button", { name: "Show the points to cover" }));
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
    await user.click(screen.getByRole("button", { name: "Go to the three cases" }));
    await answer(user, 3, 1);
    expect(screen.getByText("This question counts as remembered.")).toBeTruthy();
    expect(screen.getByText(/^Remembered:/).textContent).toBe("Remembered: 0 →to 1.");
    expect(screen.getByText(/comes back on Tuesday/)).toBeTruthy();
    expect(store.get().marks.rag).toEqual([mark(TODAY, 3, "cold", "my answer")]);
    await user.click(screen.getByRole("button", { name: "Next question (1 left)" }));
    await skip(user);
    await answer(user, 1, 1, "embed");
    expect(screen.getByText("This question does not count as remembered yet.")).toBeTruthy();
    expect(screen.getByText(/comes back tomorrow/)).toBeTruthy();
    expect(remembered(store.get())).toBe(1);
  });
  it("Later and Escape leave the question due, and the words stay", async () => {
    const user = userEvent.setup();
    store.replaceAll(at({ lessons: done("2026-12-22"), due: { rag: due } }));
    history.replaceState(null, "", "/check");
    const page = render(<Check />);
    await user.type(screen.getByRole("textbox"), "my answer");
    await user.click(screen.getByRole("link", { name: "Later" }));
    expect(location.pathname).toBe("/");
    page.unmount();
    history.replaceState(null, "", "/check");
    render(<Check />);
    expect(screen.getByRole<HTMLTextAreaElement>("textbox").value).toBe("my answer");
    await user.keyboard("{Escape}");
    expect(location.pathname).toBe("/");
    expect([store.get().due.rag, store.get().marks.rag]).toEqual([due, undefined]);
  });
  it("gives no second try after a reload, and keeps the words", async () => {
    const user = userEvent.setup();
    store.replaceAll(at({ lessons: done("2026-12-22"), due: { rag: due } }));
    render(<Check />);
    await user.type(screen.getByRole("textbox"), "half a thought");
    cleanup();
    render(<Check />);
    expect(screen.getByRole<HTMLTextAreaElement>("textbox").value).toBe("half a thought");
    await user.click(screen.getByRole("button", { name: "Go to the three cases" }));
    const first = CHECKS.rag![3]!;
    await user.click(screen.getByRole("button", { name: plain(first.options[first.ok]!.text) }));
    cleanup();
    render(<Check />);
    expect(screen.getByText("Yes, that is right.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: plain(first.options[first.ok]!.text) })).toBeNull();
    expect(store.get().marks).toEqual({});
  });
  it("says that early practice does not count, and records no answer", async () => {
    const user = userEvent.setup();
    const later = { rag: { day: "2026-12-26", gap: 0 } };
    store.replaceAll(at({ lessons: done(TODAY), due: later }));
    render(<Check />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Nothing is due today");
    expect(screen.getByText(/It does not change your counts/)).toBeTruthy();
    await user.click(screen.getByRole("button", { name: /^Practise/ }));
    await skip(user);
    await answer(user, 3, 0);
    expect(screen.getByText(/This was practice, so your counts stay the same/)).toBeTruthy();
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
    render(<ProgressPage />);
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
    render(<><Course id="" /><Check /></>);
    expect(screen.getByRole("link", { name: "Start" })).toBeTruthy();
  });
  it("loads a file from before the starting questions were removed", async () => {
    const old = { v: 1, started: TODAY, day0: { rag: "guess" }, lessons: done(TODAY), marks: { rag: [{ day: TODAY, got: 1, of: 4, kind: "start", text: "" }, { day: TODAY, got: 4, of: 4, kind: "cold", text: "" }] } };
    const read = await readBackup(file(JSON.stringify(old)));
    expect(read.ok && read.data.marks.rag).toEqual([{ day: TODAY, got: 4, of: 4, kind: "cold", text: "" }]);
    // Marks that the reader gave with ticks stay as a record, and never count as remembered.
    expect(read.ok && remembered(read.data)).toBe(0);
    expect(read.ok && stateOf(read.data, "rag")).toBe("learned");
    expect(read.ok && "day0" in read.data).toBe(false);
  });
  it("starts over only after a yes", async () => {
    const user = userEvent.setup();
    store.replaceAll(at({}));
    render(<ProgressPage />);
    await user.click(screen.getByRole("button", { name: "Start over" }));
    expect(store.get().started).not.toBeNull();
    await user.click(await screen.findByRole("button", { name: "Delete and start over" }));
    expect(store.get()).toEqual(store.empty());
  });
  it("gives everything back with Undo, and says where a broken file goes wrong", async () => {
    const user = userEvent.setup();
    store.replaceAll(at({ drills: { mine: TODAY } }));
    render(<><ProgressPage /><Notices /></>);
    await user.click(screen.getByRole("button", { name: "Start over" }));
    await user.click(await screen.findByRole("button", { name: "Delete and start over" }));
    expect(store.get()).toEqual(store.empty());
    await user.click(await screen.findByRole("button", { name: "Undo" }));
    expect(store.get().drills).toEqual({ mine: TODAY });
    await user.upload(screen.getByLabelText("Progress file"), file('{"v":2}'));
    expect((await screen.findByRole("alert")).textContent).toMatch(/Nothing changed.*Choose the .json file/);
    expect(store.get().drills).toEqual({ mine: TODAY });
  });
  it("answers an export with the name of the file", async () => {
    vi.stubGlobal("URL", Object.assign(URL, { createObjectURL: () => "blob:x", revokeObjectURL: () => {} }));
    render(<><ProgressPage /><Notices /></>);
    await userEvent.click(screen.getByRole("button", { name: "Export" }));
    expect((await screen.findByText(/^Exported/)).textContent).toContain(`plainly-progress-${dayKey()}.json`);
  });
  it("warns when the browser did not save", async () => {
    render(<ProgressPage />);
    const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("full"); });
    act(() => store.setPlanDays([1]));
    await waitFor(() => expect(screen.getByRole("alert").textContent).toContain("did not save"));
    spy.mockRestore();
  });
});
