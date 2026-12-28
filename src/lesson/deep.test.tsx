// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { CHECKS } from "@/content/all-checks";
import * as store from "@/lib/store";
import type { Ask, Reply, RunResult } from "@/worker/types";
import { build, deep } from "./deep.fixture";
import { loadAll } from "./load-all";
import { optionOrder } from "./logic";
import { MOMENT } from "./seen";
import { Player } from "./player";

const play = vi.hoisted(() => ({ sound: vi.fn(), answered: vi.fn() }));
vi.mock("@/sound/play", async (real) => ({ ...(await real<typeof import("@/sound/play")>()), ...play }));
vi.mock("@/content/lessons/embed", async () => ({ lesson: (await import("./deep.fixture")).deep }));

/** A worker that answers when the test says so. */
class FakeWorker {
  static all: FakeWorker[] = [];
  onmessage: ((e: { data: Reply }) => void) | null = null;
  onerror: (() => void) | null = null;
  asked: Ask[] = [];
  dead = false;
  constructor() { FakeWorker.all.push(this); }
  postMessage(a: Ask) { this.asked.push(a); }
  terminate() { this.dead = true; }
}
const worker = () => FakeWorker.all.at(-1)!;
const say = (data: Reply) => act(async () => { worker().onmessage?.({ data }); });
const runs = () => worker().asked.filter((a) => a.t === "run");
const test = (ok: boolean) => build.tests.map((t) => ({ call: t.call, want: t.want, got: ok ? t.want : "None", ok, error: null, printed: "" }));
const reply = (result: Partial<RunResult> = {}) => say({ t: "done", id: runs().at(-1)!.id, result: { error: null, printed: "", tests: test(true), ...result } });

let late = 0;
const real = performance.now.bind(performance);
/** Lets the reader look at the result. The clock itself runs slowly, so a busy machine can’t let the moment pass. */
const read = () => { late += MOMENT; };

globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} };
Element.prototype.scrollIntoView ??= () => {};
window.scrollTo = () => {};
beforeAll(loadAll);
beforeEach(() => {
  localStorage.clear();
  store.replaceAll(store.empty());
  FakeWorker.all = [];
  vi.stubGlobal("Worker", FakeWorker);
  vi.spyOn(performance, "now").mockImplementation(() => real() / 100 + late);
  vi.clearAllMocks();
  history.replaceState(null, "", "/lesson/embed");
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

const at = (step: string) => { store.saveStep("embed", step); return render(<Player lesson={deep} />); };
const button = (name: string | RegExp) => screen.getByRole<HTMLButtonElement>("button", { name });
const title = () => document.getElementById("ask")!.textContent;
const editor = () => screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Your Python code" });
const saved = () => store.get().lessons.embed!.step;
const inTitle = () => expect(document.activeElement).toBe(document.getElementById("ask"));
const steps = ["one", "one-ask", "rest", "two", "two-guess", "build"];

describe("the place to stop", () => {
  /** Answers the question before it and goes on. */
  const arrive = async (user: ReturnType<typeof userEvent.setup>) => { at("one-ask"); await user.keyboard("1"); read(); await user.keyboard("{Enter}"); };

  it("comes with the focus on its title, and saves the step after it", async () => {
    const user = userEvent.setup();
    await arrive(user);
    expect(title()).toBe("You have the idea");
    inTitle();
    expect(screen.getByText("Next, you see how the score is made.")).toBeTruthy();
    expect(saved()).toBe("two");
    expect(screen.getByRole("progressbar").getAttribute("aria-valuetext")).toBe("Part 1 of 4, The idea");
    expect(play.sound).toHaveBeenLastCalledWith("part");
    cleanup();
    render(<Player lesson={deep} />);
    expect(title()).toBe("Close means a small difference");
  });
  it("goes on with Enter, and back with the arrow", async () => {
    const user = userEvent.setup();
    await arrive(user);
    await user.keyboard("{Enter}");
    expect(title()).toBe("Close means a small difference");
    inTitle();
    await user.keyboard("{ArrowLeft}");
    expect(title()).toBe("You have the idea");
    await user.keyboard("{ArrowLeft}");
    expect(title()).toBe("Why does word search miss the page?");
    expect(saved()).toBe("two");
  });
  it("leads to the course", async () => {
    const user = userEvent.setup();
    await arrive(user);
    await user.click(screen.getByRole("link", { name: "Stop here for today" }));
    expect(location.pathname).toBe("/course");
    expect(saved()).toBe("two");
  });
});

describe("a guess", () => {
  const order = optionOrder(deep, 4);
  it.each([["the same", 0], ["another one", 1]])("is never right or wrong: %s", async (_, option) => {
    const user = userEvent.setup();
    at("two-guess");
    expect(screen.getByText("Make a guess. There is no wrong answer here.")).toBeTruthy();
    expect(button("Make a guess").disabled).toBe(true);
    await user.keyboard(String(order.indexOf(option) + 1));
    const boxes = [...document.querySelectorAll("[data-result] > div")].map((box) => box.textContent);
    expect(boxes).toEqual(option ? ["You guessed:Spare parts, at 10", "The result:Lost deliveries, at 5"] : ["The result, and also your guess:Lost deliveries, at 5"]);
    expect(Boolean(screen.queryByText("10 is 6 away from 4."))).toBe(option === 1);
    expect(screen.queryByText(/Not quite|that is right/)).toBeNull();
    expect(document.querySelector("main .text-bad, main .text-good")).toBeNull();
    expect(screen.queryByRole("button", { name: "Look at the picture again" })).toBeNull();
    expect(play.sound.mock.calls).toEqual([["choose"]]);
    expect(play.answered).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(button("Continue"));
    // The same press can't go on.
    await user.keyboard("{Enter}");
    expect(title()).toBe("Which page is closest to 4?");
    read();
    await user.keyboard("{Enter}");
    expect(title()).toBe(build.title);
  });
});

describe("the build", () => {
  it("starts Python one step before it, with the data and the given code, and keeps it for the build", async () => {
    const user = userEvent.setup();
    at("two");
    expect(FakeWorker.all).toHaveLength(0);
    cleanup();
    at("two-guess");
    expect(FakeWorker.all).toHaveLength(1);
    expect(worker().asked).toEqual([{ t: "setup", given: build.given, data: ["points"] }]);
    expect(screen.queryByRole("textbox")).toBeNull();
    await say({ t: "ready" });
    await user.keyboard("1");
    read();
    await user.keyboard("{Enter}");
    inTitle();
    expect(screen.getByText("Python is ready.")).toBeTruthy();
    expect(FakeWorker.all).toHaveLength(1);
    // Away from the build, nothing keeps running.
    await user.click(button("Skip for now"));
    expect(worker().dead).toBe(true);
  });
  it("shows the given code above the editor, and the hints with H", async () => {
    const user = userEvent.setup();
    at("build");
    const given = screen.getByRole("region", { name: /^Given/ });
    expect(given.textContent).toContain("def score(a, b):");
    expect(given.compareDocumentPosition(editor()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    await user.keyboard("h");
    expect(screen.getAllByText(/^Hint \d\.$/)).toHaveLength(1);
  });
  it("Enter writes a line in the editor, and Ctrl+Enter runs", async () => {
    const user = userEvent.setup();
    at("build");
    await say({ t: "ready" });
    await user.clear(editor());
    await user.type(editor(), "a{Enter}h");
    expect(editor().value).toBe("a\nh");
    expect(runs()).toHaveLength(0);
    await user.keyboard("{Control>}{Enter}{/Control}");
    expect(runs()).toHaveLength(1);
    await reply({ tests: test(false) });
    expect(document.activeElement).toBe(editor());
    expect(title()).toBe(build.title);
    // The code is there after a reload.
    cleanup();
    render(<Player lesson={deep} />);
    expect(editor().value).toBe("a\nh");
  });
  it("says why each test is there, and goes on only after all of them pass", async () => {
    const user = userEvent.setup();
    at("build");
    await say({ t: "ready" });
    const scrolled = vi.spyOn(Element.prototype, "scrollIntoView");
    await user.keyboard("{Enter}");
    expect(button("Running").getAttribute("aria-disabled")).toBe("true");
    await reply({ tests: test(false) });
    const row = screen.getByText(build.tests[0]!.why).closest("li")!;
    expect(row.textContent!.indexOf(build.tests[0]!.why)).toBeLessThan(row.textContent!.indexOf(build.tests[0]!.call));
    expect(play.sound).toHaveBeenLastCalledWith("notquite");
    expect(screen.getAllByText(/^Expected/).map((e) => e.textContent)).toEqual(["Expected 'Lost deliveries'", "Expected 'Spare parts'", "Expected about 1.667"]);
    expect(screen.queryByText(build.then[0]!)).toBeNull();
    // Only the first line of a long result comes into view, so that the code stays next to it.
    expect(scrolled.mock.contexts.at(-1)).toBe(screen.getByText(/0 of 3 tests pass/));
    expect(store.get().builds).toEqual({});
    await user.click(button("Run the tests"));
    await reply();
    expect(screen.getByText(build.then[0]!)).toBeTruthy();
    expect(play.sound).toHaveBeenLastCalledWith("right");
    expect(store.get().builds).toEqual({ embed: { build: "passed" } });
    expect(screen.queryByRole("button", { name: "Skip for now" })).toBeNull();
    expect(document.activeElement).toBe(button("Continue"));
    // The press that ran the tests, held down or given twice, must not go on.
    for (let i = 0; i < 3; i++) if (fireEvent.keyDown(document.activeElement!, { key: "Enter", repeat: true })) fireEvent.click(document.activeElement!);
    await user.keyboard("{Enter}");
    expect(title()).toBe(build.title);
    read();
    await user.keyboard("{Enter}");
    expect(screen.getByText("Case 1 of 3")).toBeTruthy();
  });
  it("leaves the cursor with a reader who writes on while the code runs", async () => {
    const user = userEvent.setup();
    at("build");
    await say({ t: "ready" });
    await user.click(editor());
    await user.keyboard("{Control>}{Enter}{/Control}x");
    await reply();
    expect(document.activeElement).toBe(editor());
    expect(button("Continue")).toBeTruthy();
  });
  it("the solution opens after a try, takes the focus and lets the reader go on", async () => {
    const user = userEvent.setup();
    at("build");
    await say({ t: "ready" });
    expect(screen.queryByRole("button", { name: "Show a solution" })).toBeNull();
    await user.keyboard("{Enter}");
    await reply({ error: { line: 2, text: "SyntaxError: invalid syntax" }, tests: [] });
    expect(screen.getByText("Line 2: SyntaxError: invalid syntax")).toBeTruthy();
    button("Show a solution").focus();
    await user.keyboard("{Enter}");
    expect(document.activeElement).toBe(screen.getByRole("heading", { name: "A solution" }));
    expect(screen.getByText(build.then[0]!)).toBeTruthy();
    expect(store.get().builds).toEqual({ embed: { build: "shown" } });
    await user.keyboard("{Enter}");
    expect(title()).toBe(build.title);
    read();
    await user.keyboard("{Enter}");
    expect(screen.getByText("Case 1 of 3")).toBeTruthy();
  });
  it("can be skipped, and is then neither done nor lost", async () => {
    const user = userEvent.setup();
    at("build");
    await user.click(button("Skip for now"));
    expect(screen.getByText("Case 1 of 3")).toBeTruthy();
    expect(document.activeElement!.tagName).toBe("H2");
    expect([saved(), store.get().builds]).toEqual(["end", {}]);
    await user.click(button("What you have read"));
    const list = within(await screen.findByRole("dialog", { name: "What you have read" }));
    expect(list.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual(["The idea", "How it works"]);
    const row = list.getByRole("button", { name: new RegExp(build.title) });
    expect(row.textContent).toContain("Not built yet");
    await user.click(row);
    expect(title()).toBe(build.title);
    expect(saved()).toBe("end");
  });
  it.each([["python", /Python did not start/], ["data", /did not load. This is not a mistake in your code/], ["given", /This is our mistake, and not yours/]] as const)("says when %s fails, tries again, and never holds the reader", async (fault, text) => {
    const user = userEvent.setup();
    at("build");
    await say({ t: "failed", fault });
    expect(screen.getByRole("alert").textContent).toMatch(text);
    expect(button("Run the tests").getAttribute("aria-disabled")).toBe("true");
    await user.click(button("Try again"));
    expect(screen.queryByRole("alert")).toBeNull();
    expect(FakeWorker.all).toHaveLength(2);
    expect(worker().asked[0]).toEqual({ t: "setup", given: build.given, data: ["points"] });
    await say({ t: "failed", fault });
    await user.click(button("Skip for now"));
    expect(screen.getByText("Case 1 of 3")).toBeTruthy();
  });
  it("a browser without workers gets the same words", () => {
    vi.stubGlobal("Worker", class { constructor() { throw new Error("blocked"); } });
    at("build");
    expect(screen.getByRole("alert").textContent).toMatch(/Python did not start/);
  });
  it("Escape leaves the lesson, but not from the code", async () => {
    const user = userEvent.setup();
    at("build");
    await user.click(editor());
    await user.keyboard("{Escape}");
    expect(location.pathname).toBe("/lesson/embed");
    act(() => (document.activeElement as HTMLElement).blur());
    await user.keyboard("{Escape}");
    expect(location.pathname).toBe("/chapter/search");
  });
  it("what comes back while the reader is on the step before makes no sound and moves nothing", async () => {
    const user = userEvent.setup();
    at("build");
    await say({ t: "ready" });
    await user.keyboard("{Enter}{ArrowLeft}");
    expect(title()).toBe("Which page is closest to 4?");
    vi.clearAllMocks();
    const focus = document.activeElement;
    await reply();
    expect(play.sound).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(focus);
    expect(store.get().builds).toEqual({ embed: { build: "passed" } });
  });
});

describe("the end of a deep lesson", () => {
  const end = (builds: store.Progress["builds"]) => {
    const ok = CHECKS.embed!.slice(0, 3).map((c) => c.ok);
    store.replaceAll({ ...store.empty(), builds, lessons: { embed: { step: "end", done: null } }, drafts: { "l-embed": { day: "2026-12-24", stage: "done", text: "", set: 0, picks: ok, at: 2 } } });
    return render(<Player lesson={deep} />);
  };
  it("says what the reader built", () => {
    end({ embed: { build: "passed" } });
    expect(screen.getByText(`You built: ${build.title}`)).toBeTruthy();
  });
  it("says when the reader only read the solution", () => {
    end({ embed: { build: "shown" } });
    expect(button(build.title).parentElement!.textContent).toBe(`You read the solution. You can still build it yourself: ${build.title}`);
  });
  it("leads to a build that waits, and comes back to the result", async () => {
    const user = userEvent.setup();
    end({});
    expect(screen.getByText(/^Not built yet:/)).toBeTruthy();
    await user.click(button(build.title));
    expect(title()).toBe(build.title);
    inTitle();
    await say({ t: "ready" });
    await user.keyboard("{Enter}");
    await reply();
    read();
    await user.keyboard("{Enter}");
    expect(screen.getByText(`You built: ${build.title}`)).toBeTruthy();
  });
  it("shows the way to go further with each new field, and an old link without them", () => {
    end({});
    const section = within(screen.getByRole("heading", { name: "Go further" }).closest("section")!);
    const [first, second] = section.getAllByRole("listitem");
    expect(first!.textContent).toMatch(/Video, easy, 10 min, from Somebody.*The same idea, drawn\.Watch: Minutes 2 to 5Find out: Why is a small difference good\?/);
    expect(second!.textContent).toMatch(/Article, 5 min, from Somebody elseAnother example\.$/);
    expect(section.getByRole("link", { name: /A deep source/ }).getAttribute("rel")).toBe("noopener noreferrer");
  });
  it("plays from the first screen to the result with the keyboard alone", async () => {
    const user = userEvent.setup();
    render(<Player lesson={deep} />);
    expect(screen.getByText("You will understand").parentElement!.textContent).toBe(`You will understand${deep.see}`);
    expect(screen.getByText("You will build").parentElement!.textContent).toBe(`You will build${deep.builds}`);
    expect(screen.getByText(/^1 minute for the idea, 8 for how it works$/)).toBeTruthy();
    await user.keyboard("{Enter}{Enter}{Enter}");
    await user.keyboard("1");
    read();
    await user.keyboard("{Enter}{Enter}{Enter}{Enter}");
    await user.keyboard("1");
    read();
    await user.keyboard("{Enter}");
    await say({ t: "ready" });
    await user.keyboard("{Enter}");
    await reply();
    for (let i = 0; i < 3; i++) { read(); await user.keyboard("{Enter}"); expect(screen.getByText(`Case ${i + 1} of 3`)).toBeTruthy(); await user.keyboard("1"); }
    read();
    await user.keyboard("{Enter}");
    expect(screen.getByText("Lesson finished")).toBeTruthy();
    inTitle();
    expect(store.get().lessons.embed!.done).toBeTruthy();
  });
});

describe("with less movement", () => {
  it("a scene that would come in moving stands at its end at once, and its words are there", async () => {
    vi.stubGlobal("matchMedia", (q: string) => ({ matches: q.includes("reduced-motion"), addEventListener() {}, removeEventListener() {} }));
    const user = userEvent.setup();
    at("two");
    await user.keyboard("{Enter}");
    expect(document.querySelector("[data-rewind]")).toBeNull();
    await waitFor(() => expect(document.querySelector("[data-say]")!.hasAttribute("data-waits")).toBe(false));
    expect(document.querySelector("[data-say]")!.textContent).toContain("We take one number away");
  });
});

describe("the course page and the text files", () => {
  it("shows a lesson with a finished idea in words, and with its time", async () => {
    const { default: Course } = await import("@/views/course");
    const row = (step: string) => {
      cleanup();
      store.replaceAll({ ...store.empty(), started: "2026-12-24", lessons: { embed: { step, done: null } } });
      render(<Course id="" />);
      return [within(screen.getByRole("region", { name: "Lessons" })).getByRole("link", { current: "step" }).textContent!, document.querySelector("[aria-labelledby=next]")!.textContent!];
    };
    for (const step of ["one", "one-ask", "rest"]) for (const text of row(step)) expect(text, step).not.toContain("Idea done");
    for (const step of ["two", "build", "end"]) for (const text of row(step)) expect(text, step).toContain("Idea done");
    expect(steps.map((s) => deep.steps.some((x) => x.id === s))).not.toContain(false);
  });
  it("writes every sentence of the new steps", async () => {
    const { lessonMarkdown } = await import("../../scripts/agents");
    const { toHtml } = await import("../../scripts/html");
    const text = lessonMarkdown("embed", "");
    for (const line of ["You have the idea", "Next, you see how the score is made.", "Make a guess. There is no wrong answer here.", build.title, "def score(a, b):", "| The closest page wins | `best(4)` | `'Lost deliveries'` |", "return max(points", "| about `1.667` |", build.then[0]!, "The part to watch: Minutes 2 to 5.", "[points.json](/data/points.json)"]) expect(text).toContain(line);
    expect(text).toMatch(/The result: \d\. Lost deliveries, at 5/);
    expect(text).not.toMatch(/undefined|\[object/);
    expect(toHtml(text)).toContain("<td>The closest page wins</td><td><code>best(4)</code></td>");
  });
});
