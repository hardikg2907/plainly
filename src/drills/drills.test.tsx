// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { DRILLS, NEEDS } from "@/content/drills";
import { LESSONS } from "@/content/lessons";
import { wordOf } from "@/content/words";
import { clean, empty, get, replaceAll } from "@/lib/store";
import { doneOn } from "@/streak/done-on";
import DrillView, { prepare } from "@/views/drill";
import Drills from "@/views/practice";
import { countOf, FILTERS, keepFilter, showDrills, showProjects } from "./filter";
import { DRILL_LINES } from "@/content/lines";
import { DRILL_LIST, LESSON_LIST, PROJECT_LIST } from "@/content/outline";
import { close, drillsOf, nextDrill, readAmount, sectionOf, suggest } from "./logic";

// These tests leave a result faster than a person can read it. seen.test.tsx covers the wait.
vi.mock("@/lesson/seen", async (real) => ({ ...(await real<typeof import("@/lesson/seen")>()), seen: () => true }));

const button = (name: string | RegExp) => screen.getByRole("button", { name });
const done = (id: string) => get().drills[id] !== undefined;
const open = async (id: string) => { render(<DrillView id={id} />); await screen.findAllByRole("heading", { level: 2 }); };

// The router does this before it shows a drill.
beforeAll(() => Promise.all(DRILLS.map((d) => prepare(d.id))));
beforeEach(() => {
  localStorage.clear();
  replaceAll(empty());
  vi.stubGlobal("scrollTo", () => {});
  Element.prototype.scrollIntoView = () => {};
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });

describe("logic", () => {
  it("reads amounts the way people type them", () => {
    expect(["1,650", "1 650", "3.1", "3,1", "27%", "3.1 GB", ".5"].map((t) => readAmount(t, "GB"))).toEqual([1650, 1650, 3.1, 3.1, 27, 3.1, 0.5]);
    expect(["€0.40", "6 cent", "6 cents"].map((t) => readAmount(t, "cents"))).toEqual([0.4, 6, 6]);
    expect(["", "abc", "1,2,3", "-4", "1e3"].map((t) => readAmount(t))).toEqual([null, null, null, null, null]);
    expect(close(3.22, { value: 3.07, tolerance: 0.15 })).toBe(true);
    expect(close(3.3, { value: 3.07, tolerance: 0.15 })).toBe(false);
  });
  it("suggests drills of finished lessons from one section", () => {
    const lesson = { step: "", done: "2026-12-01" };
    expect(suggest({ lessons: {}, drills: {} })).toBeNull();
    // The only drill of this lesson is for talking, so Practice has nothing for it.
    expect(suggest({ lessons: { rag: lesson }, drills: {} })).toBeNull();
    expect(suggest({ lessons: { rag: lesson }, drills: {} }, "interview")!.id).toBe("explain-rag");
    const hybrid = { lessons: { hybrid: lesson }, drills: {} };
    expect(suggest(hybrid)).toBeNull();
    expect(suggest(hybrid, "interview")!.id).toBe("router-or-rrf");
    expect(suggest({ lessons: { hybrid: lesson, chunk: lesson }, drills: {} })!.id).toBe("earbuds-log");
    expect(suggest({ lessons: { embed: lesson }, drills: { "two-models": "2026-12-05", "size-and-cost": "2026-12-03" } })!.id).toBe("size-and-cost");
  });
  it("always has a next drill in the same section", () => {
    const all = Object.fromEntries(DRILLS.map((d) => [d.id, "2026-12-01"]));
    for (const d of DRILLS) for (const drills of [{}, all]) {
      const next = nextDrill({ lessons: {}, drills }, d.id);
      expect([next.id === d.id, sectionOf(next)]).toEqual([false, sectionOf(d)]);
    }
  });
});

describe("pages", () => {
  it("lists every hands-on drill, marks the done ones and suggests one", () => {
    replaceAll({ ...empty(), drills: { "two-models": "2026-01-02" }, lessons: { embed: { step: "", done: "2026-01-01" } } });
    render(<Drills />);
    for (const d of drillsOf("practice", DRILL_LINES)) expect(screen.getAllByText(d.title).length).toBeGreaterThan(0);
    for (const d of drillsOf("interview", DRILL_LINES)) expect(screen.queryByText(d.title)).toBeNull();
    expect(screen.queryByRole("region", { name: "Follow-up rounds" })).toBeNull();
    expect(document.body.textContent).not.toMatch(/interview/i);
    expect(screen.getAllByText(/^Done /)).toHaveLength(1);
    expect(screen.getByRole("link", { name: "Start the drill" }).getAttribute("href")).toBe("/drills/size-and-cost");
    // A drill that waits names its lesson, and a project says that it comes after all of them.
    expect(screen.getAllByText("After: Chunking")).toHaveLength(drillsOf("practice", DRILL_LIST).filter((d) => d.lesson === "chunk").length);
    expect(screen.getAllByText(`After all ${LESSONS.filter((l) => l.chapter === LESSONS[0]!.chapter).length} lessons`)).toHaveLength(3);
  });
  it("sends a new reader to the first lesson", () => {
    render(<Drills />);
    expect(screen.getByRole("link", { name: "Start the lesson" }).getAttribute("href")).toBe(`/lesson/${LESSONS[0]!.id}`);
  });
  it("says what to know first, and is kind about a lesson that is not done", async () => {
    for (const d of DRILLS) {
      expect(NEEDS[d.id]).toBeTruthy();
      for (const [, id] of NEEDS[d.id]!.matchAll(/\[\[([a-z0-9-]+)/g)) expect(wordOf(id!)).toBeTruthy();
    }
    await open("two-models");
    expect(screen.getByText(/you can still try this drill/)).toBeTruthy();
    expect(screen.getByRole("link", { name: "Embeddings and vector search" }).getAttribute("href")).toBe("/lesson/embed");
    cleanup();
    replaceAll({ ...empty(), lessons: { embed: { step: "", done: "2026-01-01" } } });
    await open("two-models");
    expect(screen.queryByText(/you can still try/)).toBeNull();
  });
  it("explains an unknown address", () => {
    render(<DrillView id="nope" />);
    expect(screen.getByRole("link", { name: "See all drills" })).toBeTruthy();
  });
});

describe("bug and log", () => {
  it("answers a wrong line with its note, then accepts either right line", async () => {
    await open("two-models");
    await userEvent.click(button(/db.save/));
    expect(screen.getByText(/Saving is fine/)).toBeTruthy();
    await userEvent.click(button(/# search.py/));
    expect(screen.getByText(/This is a comment/)).toBeTruthy();
    expect(done("two-models")).toBe(false);
    await userEvent.click(button(/vector = embed\(query/));
    expect(screen.getByText(/Lines 3 and 8/)).toBeTruthy();
    expect(done("two-models")).toBe(true);
    // The end scrolls to itself, so it waits until the reader has read the answer.
    expect(screen.queryByRole("link", { name: /^Next:/ })).toBeNull();
    await userEvent.click(button("Finish the drill"));
    expect(screen.getByRole("link", { name: /^Next:/ })).toBeTruthy();
  });
  it("plays the log, with a hint and a way out after two tries", async () => {
    await open("earbuds-log");
    expect(screen.queryByRole("button", { name: "Show me" })).toBeNull();
    await userEvent.click(button("Hint"));
    expect(screen.getByText(/Which important words disappear/)).toBeTruthy();
    await userEvent.click(button(/The model|You have 30 days/));
    await userEvent.click(button(/uses the top 3 results/));
    await userEvent.click(button("Show me"));
    expect(screen.getByText(/The problem is in line 2/)).toBeTruthy();
    expect(done("earbuds-log")).toBe(true);
  });
  it("takes either of the two lines that make the leak", async () => {
    await open("tune-log");
    await userEvent.click(button(/adapter of step 600/));
    expect(screen.getByText(/lowest validation loss is the usual rule/)).toBeTruthy();
    await userEvent.click(button(/at random: 1,600 train/));
    expect(screen.getByText(/Lines 4 and 5/)).toBeTruthy();
    expect(done("tune-log")).toBe(true);
  });
});

it("numbers: tolerance, a way out after two wrong tries, and the calculation", async () => {
  await open("size-and-cost");
  const type = async (t: string) => { await userEvent.clear(screen.getByRole("textbox")); await userEvent.type(screen.getByRole("textbox"), `${t}{Enter}`); };
  await type("abc");
  expect(screen.getByText(/Type a number/)).toBeTruthy();
  await type("3.1");
  expect(screen.getByText(/3,072,000,000 bytes/)).toBeTruthy();
  await userEvent.click(button("Next calculation"));
  await type("1,000");
  expect(screen.getByText(/1,000 is too low/)).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Show me" })).toBeNull();
  await type("2000");
  await userEvent.click(button("Show me"));
  await userEvent.click(button("Next calculation"));
  expect(done("size-and-cost")).toBe(false);
  await type("27%");
  expect(done("size-and-cost")).toBe(true);
});

it("choose: own points first, then the other side", async () => {
  await open("router-or-rrf");
  await userEvent.click(screen.getByRole("radio", { name: /RRF/ }));
  const why = screen.getByRole<HTMLTextAreaElement>("textbox");
  expect(why.value).toBe("Because ");
  await userEvent.type(why, "codes vary");
  await userEvent.click(button("Compare my reasons"));
  expect(screen.getByText("Because codes vary")).toBeTruthy();
  expect(screen.getByText(/no rule to maintain/)).toBeTruthy();
  expect(screen.queryByText(/It scores best on our test set/)).toBeNull();
  await userEvent.click(button("See the other side"));
  expect(screen.getByText(/It scores best on our test set/)).toBeTruthy();
  expect(screen.getByRole("link", { name: /Open in Claude/ }).getAttribute("href")).toContain(encodeURIComponent("codes vary"));
  expect(done("router-or-rrf")).toBe(true);
});

/** A result ignores a press that comes faster than a reader can see it. */
const later = () => new Promise((r) => setTimeout(r, 650));

it("choose with jobs: one job at a time, then the solution", async () => {
  await open("four-jobs");
  await userEvent.click(button("Thinking"));
  expect(screen.getByText("Not quite.")).toBeTruthy();
  expect(screen.getByText(/1 more right in 100/)).toBeTruthy();
  expect(screen.getByText(/It is right on 96/)).toBeTruthy();
  expect(screen.queryByText(/does not say which team/)).toBeNull();
  await userEvent.click(button("Show the other reasons"));
  expect(screen.getByText(/does not say which team/)).toBeTruthy();
  for (const key of ["4", "1", "3"]) {
    await later();
    await userEvent.click(button("Next job"));
    await userEvent.keyboard(key);
  }
  expect(done("four-jobs")).toBe(true);
  await later();
  await userEvent.click(button("See the solution"));
  expect(screen.getByRole("table")).toBeTruthy();
  await userEvent.click(button("Finish the drill"));
  expect(screen.getByRole("heading", { name: /Drill done/ })).toBeTruthy();
});

it("choose with jobs: a reload comes back to the same job with the earlier choices", async () => {
  await open("four-jobs");
  await userEvent.click(button("Only the answer"));
  await later();
  await userEvent.click(button("Next job"));
  cleanup();
  await open("four-jobs");
  expect(screen.getByRole("heading", { name: "Permission for a change" })).toBeTruthy();
  await userEvent.click(button(/Letters from tenants.*You chose “Only the answer”, which is right/));
  expect(screen.getByText("Yes, that is right.")).toBeTruthy();
});

it("talk: the timer waits for a click, counts by the clock and ends calmly", async () => {
  await open("explain-rag");
  vi.useFakeTimers();
  act(() => { vi.advanceTimersByTime(5000); });
  expect(screen.getByRole("timer").textContent).toBe("1:00");
  fireEvent.click(button("Start talking"));
  act(() => { vi.advanceTimersByTime(10_000); });
  expect(screen.getByRole("timer").textContent).toBe("0:50");
  act(() => { vi.advanceTimersByTime(60_000); });
  expect(screen.getByText(/Time is up/)).toBeTruthy();
  fireEvent.click(button("I have finished"));
  expect(screen.queryByRole("checkbox")).toBeNull();
  expect(done("explain-rag")).toBe(true);
});

it("design: a box for each part, saved notes, then the points part by part", async () => {
  await open("contracts");
  expect(screen.getAllByRole("textbox")).toHaveLength(6);
  await userEvent.type(screen.getByRole("textbox", { name: /^Search/ }), "hybrid search");
  cleanup();
  await open("contracts");
  await userEvent.click(button("Compare my design"));
  expect(screen.getByText(/what are three real questions/)).toBeTruthy();
  await userEvent.click(button("Next: Get the text"));
  await userEvent.click(button("Next: Search"));
  expect(screen.getByText("hybrid search")).toBeTruthy();
  for (const n of ["Next: Answer", "Next: Prove it", "Next: What breaks", "Finish the drill"]) await userEvent.click(button(n));
  expect(done("contracts")).toBe(true);
});

describe("the filters of Practice", () => {
  const lesson = { step: "", done: "2026-12-01" };
  const having = (lessons: string[], drills: string[] = []) => ({ ...empty(), started: "2026-12-01", lessons: Object.fromEntries(lessons.map((id) => [id, lesson])), drills: Object.fromEntries(drills.map((id) => [id, "2026-12-02"])) });
  afterEach(() => keepFilter("all"));

  it("puts what is ready first and what is done last", () => {
    const p = having(["embed", "hybrid"], ["two-models"]), ids = showDrills(p, DRILL_LIST, "all").map((d) => d.id);
    expect(ids[0]).toBe("size-and-cost");
    expect(ids.at(-1)).toBe("two-models");
    expect(ids).toHaveLength(drillsOf("practice", DRILL_LIST).length);
    expect(showDrills(p, DRILL_LIST, "ready").map((d) => d.id)).toEqual(["size-and-cost"]);
  });
  it("shows each drill and project under one kind", () => {
    const kinds = FILTERS.map((f) => f.id).filter((id) => id !== "all" && id !== "ready");
    expect(kinds.reduce((n, id) => n + countOf(empty(), id), 0)).toBe(countOf(empty(), "all"));
  });
  it("a project is ready after all the lessons of its chapter", () => {
    expect(showProjects(empty(), PROJECT_LIST, "ready")).toEqual([]);
    expect(showProjects(having(LESSON_LIST.map((l) => l.id)), PROJECT_LIST, "ready")).toEqual(PROJECT_LIST);
  });
  it("says why nothing is ready, and keeps the choice for the way back", async () => {
    const page = render(<Drills />);
    await userEvent.click(button(/^Ready for you/));
    expect(screen.getByText("Nothing is ready yet")).toBeTruthy();
    await userEvent.click(button(/^Projects/));
    page.unmount();
    render(<Drills />);
    expect(button(/^Projects/).getAttribute("aria-pressed")).toBe("true");
    expect(screen.queryByText("Nothing is ready yet")).toBeNull();
  });
});

it("Escape leaves a drill", async () => {
  history.replaceState(null, "", "/drills/two-models");
  await open("two-models");
  await userEvent.keyboard("{Escape}");
  expect(location.pathname).toBe("/practice");
});

it("loads saved data about drills that left the site", () => {
  const old = { "write-recall": "2026-12-02", "write-rrf": "2026-12-02" };
  replaceAll(clean({ ...empty(), drills: old, drillDays: { "write-recall": ["2026-12-02"] }, drafts: { "write-recall": "def f(): pass" }, activeDays: ["2026-12-02"] })!);
  render(<Drills />);
  expect(screen.getAllByRole("link").length).toBeGreaterThan(0);
  expect(doneOn(get(), "2026-12-02").map((e) => e.title)).toEqual(["Practice"]);
  cleanup();
  render(<DrillView id="write-recall" />);
  expect(screen.getByRole("link", { name: "See all drills" })).toBeTruthy();
});

it("a drill for talking or design leads back to the interview page", async () => {
  history.replaceState(null, "", "/drills/explain-rag");
  await open("explain-rag");
  expect(screen.getByRole("link", { name: "Interview" }).getAttribute("href")).toBe("/interview");
  await userEvent.keyboard("{Escape}");
  expect(location.pathname).toBe("/interview");
});
