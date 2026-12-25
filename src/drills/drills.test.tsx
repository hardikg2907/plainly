// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { DRILLS, NEEDS } from "@/content/drills";
import { LESSONS } from "@/content/lessons";
import { wordOf } from "@/content/words";
import { empty, get, replaceAll } from "@/lib/store";
import DrillView, { prepare } from "@/views/drill";
import Drills from "@/views/practice";
import type { Ask, Reply, RunResult } from "@/worker/types";
import { countOf, FILTERS, keepFilter, showDrills, showProjects } from "./filter";
import { DRILL_LIST, LESSON_LIST, PROJECT_LIST } from "@/content/outline";
import { close, drillsOf, nextDrill, readAmount, sectionOf, suggest } from "./logic";

// These tests leave a result faster than a person can read it. seen.test.tsx covers the wait.
vi.mock("@/lesson/seen", async (real) => ({ ...(await real<typeof import("@/lesson/seen")>()), seen: () => true }));

class FakeWorker {
  static all: FakeWorker[] = [];
  onmessage: ((e: { data: Reply }) => void) | null = null;
  onerror: (() => void) | null = null;
  asked: Extract<Ask, { t: "run" }>[] = [];
  dead = false;
  constructor() { FakeWorker.all.push(this); }
  postMessage(a: Ask) { if (a.t === "run") this.asked.push(a); }
  terminate() { this.dead = true; }
  say(data: Reply) { act(() => this.onmessage?.({ data })); }
}
const worker = () => FakeWorker.all.at(-1)!;
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const done = (id: string) => get().drills[id] !== undefined;
const open = async (id: string) => { render(<DrillView id={id} />); await screen.findAllByRole("heading", { level: 2 }); };

// The router does this before it shows a drill.
beforeAll(() => Promise.all(DRILLS.map((d) => prepare(d.id))));
beforeEach(() => {
  localStorage.clear();
  replaceAll(empty());
  FakeWorker.all = [];
  vi.stubGlobal("Worker", FakeWorker);
  vi.stubGlobal("scrollTo", () => {});
  Element.prototype.scrollIntoView = () => {};
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });

describe("logic", () => {
  it("reads amounts the way people type them", () => {
    expect(["1,650", "1 650", "3.1", "3,1", "27%", "3.1 GB", ".5"].map((t) => readAmount(t, "GB"))).toEqual([1650, 1650, 3.1, 3.1, 27, 3.1, 0.5]);
    expect(["", "abc", "1,2,3", "-4", "1e3"].map((t) => readAmount(t))).toEqual([null, null, null, null, null]);
    expect(close(3.22, { value: 3.07, tolerance: 0.15 })).toBe(true);
    expect(close(3.3, { value: 3.07, tolerance: 0.15 })).toBe(false);
  });
  it("suggests drills of finished lessons from one section, and by-hand drills last", () => {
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
    for (const d of drillsOf("practice", DRILL_LIST)) expect(screen.getAllByText(d.title).length).toBeGreaterThan(0);
    for (const d of drillsOf("interview", DRILL_LIST)) expect(screen.queryByText(d.title)).toBeNull();
    expect(screen.queryByRole("region", { name: "Follow-up rounds" })).toBeNull();
    expect(document.body.textContent).not.toMatch(/interview/i);
    expect(screen.getAllByText(/^Done /)).toHaveLength(1);
    expect(screen.getByRole("link", { name: "Start the drill" }).getAttribute("href")).toBe("/drills/size-and-cost");
    expect(screen.getAllByText(/\(optional\)/)).toHaveLength(DRILLS.filter((d) => d.kind === "code").length);
    // A drill that waits names its lesson, and a project says that it comes after all of them.
    expect(screen.getAllByText("After: Chunking")).toHaveLength(drillsOf("practice", DRILL_LIST).filter((d) => d.lesson === "chunk").length);
    expect(screen.getAllByText(`After all ${LESSONS.length} lessons`)).toHaveLength(3);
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
    await userEvent.click(button(/vector = embed\(question/));
    expect(screen.getByText(/Lines 3 and 8/)).toBeTruthy();
    expect(done("two-models")).toBe(true);
    expect(screen.getByRole("link", { name: /^Next:/ })).toBeTruthy();
  });
  it("plays the log, with a hint and a way out after two tries", async () => {
    await open("earbuds-log");
    expect(screen.queryByRole("button", { name: "Show me" })).toBeNull();
    await userEvent.click(button("Hint"));
    expect(screen.getByText(/Which important words disappear/)).toBeTruthy();
    await userEvent.click(button(/The model|You have 30 days/));
    await userEvent.click(button(/uses results 1 to 3/));
    await userEvent.click(button("Show me"));
    expect(screen.getByText(/The problem is in line 2/)).toBeTruthy();
    expect(done("earbuds-log")).toBe(true);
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

describe("code", () => {
  const editor = () => screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Your Python code" });
  const test = { call: "f()", want: "1", got: "1", ok: true, error: null, printed: "" };
  const reply = (result: Partial<RunResult>) => worker().say({ t: "done", id: worker().asked.at(-1)!.id, result: { error: null, printed: "", tests: [], ...result } });
  const start = async () => { await open("write-recall").catch(() => {}); await screen.findByRole("textbox", { name: "Your Python code" }); };

  it("waits for Python, shows results, and finishes when all tests pass", async () => {
    render(<DrillView id="write-recall" />);
    await screen.findByText(/Python is starting/);
    await userEvent.click(button("Run the tests"));
    expect(worker().asked).toHaveLength(0);
    worker().say({ t: "ready" });
    expect(worker().asked[0]!.code).toContain("def recall_at_k(results, right, k):");
    reply({ printed: "hello", tests: [test, { ...test, call: "f(2)", ok: false, got: "None" }] });
    const failed = (await screen.findByText("f(2)")).closest("li")!;
    expect(within(failed).getByText("None")).toBeTruthy();
    expect(within(failed).getByText("Failed")).toBeTruthy();
    expect(screen.getByText("hello")).toBeTruthy();
    expect(done("write-recall")).toBe(false);
    await userEvent.click(button("Run the tests"));
    reply({ tests: [test] });
    await screen.findByText(/empty list matters/);
    expect(done("write-recall")).toBe(true);
  });
  it("shows an error with its line, and opens hints one by one and the solution after a try", async () => {
    render(<DrillView id="write-recall" />);
    await screen.findByText(/Python is starting/);
    worker().say({ t: "ready" });
    expect(screen.queryByRole("button", { name: "Show a solution" })).toBeNull();
    await userEvent.click(button("Hint (1 of 3)"));
    expect(screen.getAllByText(/^Hint \d\.$/)).toHaveLength(1);
    await userEvent.click(button("Run the tests"));
    reply({ error: { line: 2, text: "SyntaxError: invalid syntax" } });
    expect(await screen.findByText("Line 2: SyntaxError: invalid syntax")).toBeTruthy();
    await userEvent.click(button("Show a solution"));
    await userEvent.click(button("Finish the drill"));
    expect(done("write-recall")).toBe(true);
  });
  it("stops an endless loop after 5 seconds and starts a new worker", async () => {
    render(<DrillView id="write-recall" />);
    await screen.findByText(/Python is starting/);
    const first = worker();
    first.say({ t: "ready" });
    vi.useFakeTimers();
    fireEvent.click(button("Run the tests"));
    await act(async () => { await vi.advanceTimersByTimeAsync(4900); });
    expect(first.dead).toBe(false);
    await act(async () => { await vi.advanceTimersByTimeAsync(200); });
    expect(first.dead).toBe(true);
    expect(worker()).not.toBe(first);
    expect(screen.getByText(/We stopped your code/)).toBeTruthy();
  });
  it("says when Python can't start, and tries again", async () => {
    render(<DrillView id="write-recall" />);
    await screen.findByText(/Python is starting/);
    worker().say({ t: "failed", fault: "python" });
    await userEvent.click(button("Try again"));
    expect(FakeWorker.all).toHaveLength(2);
    expect(screen.getByText(/Python is starting/)).toBeTruthy();
  });
  it("indents, keeps the indentation, lets the keyboard leave, and saves the code", async () => {
    await start();
    await userEvent.clear(editor());
    await userEvent.type(editor(), "if x:{Enter}y{Enter}z{Tab}");
    expect(editor().value).toBe("if x:\n    y\n    z    ");
    await userEvent.tab({ shift: true });
    expect(editor().value).toBe("if x:\n    y\nz    ");
    expect(document.activeElement).toBe(editor());
    await userEvent.keyboard("{Escape}");
    await userEvent.tab();
    expect(document.activeElement).not.toBe(editor());
    cleanup();
    await start();
    expect(editor().value).toBe("if x:\n    y\nz    ");
  });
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

it("Escape leaves a drill, but not from the code", async () => {
  history.replaceState(null, "", "/drills/write-recall");
  render(<DrillView id="write-recall" />);
  (await screen.findByLabelText("Your Python code")).focus();
  await userEvent.keyboard("{Escape}");
  expect(location.pathname).toBe("/drills/write-recall");
  act(() => (document.activeElement as HTMLElement).blur());
  await userEvent.keyboard("{Escape}");
  expect(location.pathname).toBe("/practice");
});

it("a drill for talking or design leads back to the interview page", async () => {
  history.replaceState(null, "", "/drills/explain-rag");
  await open("explain-rag");
  expect(screen.getByRole("link", { name: "Interview" }).getAttribute("href")).toBe("/interview");
  await userEvent.keyboard("{Escape}");
  expect(location.pathname).toBe("/interview");
});
