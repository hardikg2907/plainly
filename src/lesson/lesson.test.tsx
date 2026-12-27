// @vitest-environment jsdom
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LESSONS } from "@/content/lessons";
import { lesson as embed } from "@/content/lessons/embed";
import { lesson as rag } from "@/content/lessons/rag";
import type { AskStep, Lesson, Pipe } from "@/content/types";
import { WORDS } from "@/content/words";
import answers from "@/data/model.json";
import { plain } from "@/lib/markup";
import * as store from "@/lib/store";
import { arrange, isAsk, lastShow, mixed, needsPicture, optionOrder, panelAt, pipeAt, readNumber } from "./logic";
import { usedBoxes } from "./picture";
import { edges, layoutOf, line, missing, pointsOn } from "./pipe-layout";
import { Player } from "./player";
import { partsOf } from "./show";
import { loadFile, SCENE_FILES, sceneName } from "./load";
import { loadAll } from "./load-all";
import { piles } from "./scenes/piles";
import { ORDERED } from "./ordered.fixture";

// These tests leave a result faster than a person can read it. seen.test.tsx covers the wait.
vi.mock("@/lesson/seen", async (real) => ({ ...(await real<typeof import("@/lesson/seen")>()), seen: () => true }));

beforeAll(loadAll);
// jsdom has no layout and no pointer capture, and the list to choose from asks for both.
Element.prototype.scrollIntoView ??= () => {};
Element.prototype.hasPointerCapture ??= () => false;
globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} };
window.scrollTo = () => {};
beforeEach(() => store.replaceAll(store.empty()));
afterEach(cleanup);

const button = (name: string | RegExp) => screen.getByRole("button", { name });
const ask = () => document.getElementById("ask")!.textContent;
const LINK = /\[\[([a-z0-9-]+)(?:\|([^\]]+))?\]\]/g;
const first = rag.steps[0]!;
const question = rag.steps[1]!;
if (first.kind !== "show" || question.kind !== "choice") throw new Error("this test needs a show step, and then a choice");

describe("a lesson", () => {
  it("shows first, then asks, and goes back one beat at a time", async () => {
    const user = userEvent.setup();
    const view = render(<Player lesson={rag} />);
    expect(screen.queryByRole("textbox")).toBeNull();
    await user.click(button("Start"));
    expect(ask()).toBe(first.title);
    for (let i = 1; i < first.beats.length; i++) await user.keyboard("{Enter}");
    // One thought at a time.
    const said = () => document.querySelector("[data-say]")!.textContent;
    const text = (beat: number) => partsOf(plain(first.beats[beat]!.say)).join("");
    expect(said()).toBe(text(first.beats.length - 1));
    await user.keyboard("{Backspace}");
    expect(said()).toBe(text(first.beats.length - 2));
    await user.click(button("Play again"));
    await user.click(button("Continue"));
    await user.click(button("Continue"));
    expect(ask()).toContain(plain(question.ask));
    expect(store.get().lessons.rag?.step).toBe(rag.steps[1]!.id);

    await user.keyboard("h");
    expect(screen.getByText("Hint:")).toBeTruthy();
    await user.keyboard(String(optionOrder(rag, 1).indexOf(0) + 1));
    expect(screen.getByText("Not quite.")).toBeTruthy();
    expect(document.body.textContent).toContain(plain(question.miss[0]!));
    expect(document.activeElement).toBe(button("Continue"));
    // The thoughts open over the question, so the reader keeps their place.
    await user.click(button("Look at the picture again"));
    const panel = within(await screen.findByRole("dialog", { name: `The picture again: ${first.title}` }));
    expect(panel.getByText(`1 of ${first.beats.length}`)).toBeTruthy();
    for (let i = 1; i < first.beats.length; i++) await user.click(panel.getByRole("button", { name: "Continue" }));
    await user.click(panel.getByRole("button", { name: "Back to the question" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(ask()).toContain(plain(question.ask));
    expect(document.activeElement).toBe(button("Look at the picture again"));

    view.unmount();
    render(<Player lesson={rag} />);
    expect(ask()).toContain(plain(question.ask));
  });

  it("orders items by click, with undo", async () => {
    const user = userEvent.setup();
    const lesson = ORDERED;
    const index = lesson.steps.findIndex((s) => s.kind === "order");
    const step = lesson.steps[index]!;
    if (step.kind !== "order") throw new Error("no order step");
    expect(mixed(step.items)).not.toEqual(step.items);
    store.saveStep(lesson.id, step.id);
    render(<Player lesson={lesson} />);
    await user.click(button(new RegExp(step.items[1]!)));
    await user.click(button("Undo"));
    for (const item of step.items) await user.click(button(new RegExp(item)));
    await user.click(button("Check my order"));
    expect(screen.getByText("Yes, that is right.")).toBeTruthy();
  });

  it.each(LESSONS.map((l) => [l.id, l] as const))("%s plays every beat and every question to the end", async (_, lesson: Lesson) => {
    const user = userEvent.setup();
    render(<Player lesson={lesson} />);
    await user.click(button("Start"));
    for (const [at, step] of lesson.steps.entries()) {
      if (step.kind === "show") {
        expect(ask()).toBe(step.title);
        for (const _beat of step.beats) await user.click(button("Continue"));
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
  }, 20_000);
});

describe("the order of the options", () => {
  const choices = LESSONS.flatMap((l) => l.steps.flatMap((s, i) => (s.kind === "choice" && !s.guess ? [{ l, s, i, order: optionOrder(l, i) }] : [])));

  it("keeps every option, and new words do not move them", () => {
    for (const { l, s, i, order } of choices) {
      expect([...order].sort(), s.ask).toEqual(s.options.map((_, k) => k));
      const reworded = { ...l, steps: l.steps.map((x) => (x === s ? { ...s, options: s.options.map((o) => `${o}, in other words`) } : x)) };
      if (!s.options.includes("Page A")) expect(optionOrder(reworded, i)).toEqual(order);
    }
  });
  it("the right option is not in one place in more than half of the steps", () => {
    for (const chapter of new Set(LESSONS.map((l) => l.chapter))) {
      const places = choices.filter((c) => c.l.chapter === chapter).map((c) => c.order.indexOf(c.s.ok));
      for (const place of [0, 1, 2, 3]) expect(places.filter((p) => p === place).length, `${chapter}: the right option is at place ${place + 1} too often (${places}). Change the id of a step.`).toBeLessThanOrEqual(places.length / 2);
    }
  });
  it("names such as Page A and Page B stay in order", () => {
    const named = choices.filter((c) => c.s.options.includes("Page A"));
    expect(named.length).toBeGreaterThan(0);
    for (const c of named) expect(c.order).toEqual([0, 1]);
  });
  it("a click, a key and the reason follow the order on screen, also after Back", async () => {
    const user = userEvent.setup();
    const c = choices.find((x) => x.order.some((o, i) => o !== i))!;
    const options = () => within(screen.getByRole("region", { name: "Lesson step" })).getAllByRole("listitem");
    const names = () => options().map((li) => li.textContent);
    for (const way of ["key", "click"]) for (const [i, o] of c.order.entries()) {
      store.saveStep(c.l.id, c.s.id);
      render(<Player lesson={c.l} />);
      const before = names();
      expect(before).toEqual(c.order.map((k, n) => `${n + 1}${c.s.options[k]}`));
      await user.keyboard("{Backspace}");
      await user.click(button("Continue"));
      expect(names()).toEqual(before);
      if (way === "key") await user.keyboard(String(i + 1));
      else await user.click(options()[i]!.querySelector("button")!);
      if (o === c.s.ok) expect(screen.getByText("Yes, that is right.")).toBeTruthy();
      else {
        expect(screen.getByText("You chose").parentElement!.textContent).toBe(`You chose${c.s.options[o]}`);
        expect(screen.getByText(c.s.miss[o]!)).toBeTruthy();
      }
      cleanup();
    }
  });
});

describe("teach before asking", () => {
  const textOf = (s: AskStep) => [...(s.teach ?? []), s.ask, ...(s.kind === "choice" ? s.options : s.kind === "order" ? s.items : [])].join(" ");
  /** The words that the reader must have met before a question may use them. A text can use a common word before its link, so only special names count. */
  const names = new Map<string, RegExp>(WORDS.filter((w) => !["model", "training", "chunk"].includes(w.id)).map((w) => [w.id, new RegExp(`\\b${w.name.replace(/[@]/g, "\\@")}`, "i")]));

  it.each(LESSONS.map((l) => [l.id, l] as const))("%s starts with a show step, and each question follows one", (_, lesson) => {
    expect(lesson.steps[0]!.kind, "The first step shows an idea.").toBe("show");
    lesson.steps.forEach((s, i) => { if (isAsk(s)) expect(lesson.steps[i - 1]!.kind, s.ask).toBe("show"); });
    expect(new Set(lesson.steps.map((s) => s.id)).size).toBe(lesson.steps.length);
    const shows = lesson.steps.filter((s) => s.kind === "show");
    for (const s of shows.filter((s) => !s.wide)) { expect(s.beats.length, s.title).toBeGreaterThanOrEqual(2); expect(s.beats.length, s.title).toBeLessThanOrEqual(12); }
    expect(lesson.steps.length - shows.length, "A lesson needs three or more steps that are not show steps, such as questions.").toBeGreaterThanOrEqual(3);
    expect(["show", "build"], "The last step is a show step or a build.").toContain(lesson.steps.at(-1)!.kind);
    // The second half begins a part of the bar, or its first steps would belong to the idea.
    const rest = lesson.steps.findIndex((s) => s.kind === "rest");
    expect(lesson.steps.filter((s) => s.kind === "rest").length).toBeLessThanOrEqual(1);
    if (rest >= 0) expect(["show", "build"]).toContain(lesson.steps[rest + 1]!.kind);
  });

  it("each word link is in a show step, and no question uses a word before that", () => {
    const known = new Set<string>();
    for (const lesson of LESSONS)
      for (const s of lesson.steps) {
        if (s.kind === "show") {
          expect(s.title, lesson.id).not.toMatch(LINK);
          for (const b of s.beats) for (const m of b.say.matchAll(LINK)) known.add(m[1]!);
          continue;
        }
        if (!isAsk(s)) continue;
        const all = JSON.stringify(s);
        for (const m of all.matchAll(LINK)) expect(known.has(m[1]!), `${lesson.id}: ${s.ask} links ${m[1]}`).toBe(true);
        for (const [id, name] of names) if (name.test(textOf(s))) expect(known.has(id), `${lesson.id}: ${s.ask} uses ${id}`).toBe(true);
      }
    expect([...known].sort()).toEqual(WORDS.map((w) => w.id).sort());
  });

  it("every wrong option says why it is wrong", () => {
    for (const l of LESSONS) for (const s of l.steps) if (s.kind === "choice" && !s.guess) expect(Object.keys(s.miss).map(Number), s.ask).toEqual(s.options.map((_, i) => i).filter((i) => i !== s.ok));
  });

  it("the picture of a question was shown before it", () => {
    for (const l of LESSONS) {
      const seen = new Set<string>();
      for (const s of l.steps) {
        if (s.kind === "show") { for (const b of s.beats) if (b.panel?.p === "scene") seen.add(`${b.panel.id} ${b.panel.at}`); }
        else if (isAsk(s) && s.panel?.p === "scene") expect(seen, s.ask).toContain(`${s.panel.id} ${s.panel.at}`);
      }
    }
  });

  it("every beat of a show step has a picture that exists, in order", async () => {
    for (const l of LESSONS) for (const s of l.steps) if (s.kind === "show") for (const b of s.beats) {
      expect(b.pic.length, b.say).toBeGreaterThan(10);
      expect(b.panel ?? b.pipe, b.say).toBeTruthy();
      if (b.panel?.p === "scene") expect(SCENE_FILES[b.panel.id] === "embed" ? await vi.importActual<Record<string, unknown>>("./scenes/embed") : await loadFile(SCENE_FILES[b.panel.id]), b.panel.id).toHaveProperty(sceneName(b.panel.id));
    }
  });

  it("a beat is short", () => {
    for (const l of LESSONS) for (const s of l.steps) if (s.kind === "show") for (const b of s.beats) {
      const text = b.say.replace(LINK, (_, id, t) => t ?? id);
      expect(text.split(/\s+/).length, text).toBeLessThanOrEqual(45);
      expect(partsOf(text).length, text).toBeLessThanOrEqual(2);
      for (const sentence of text.split(/[.?!:]”?\s/)) expect(sentence.split(" ").length, sentence).toBeLessThanOrEqual(24);
    }
  });
});

describe("the picture of a question", () => {
  const open = (lesson: Lesson, step: number) => { store.saveStep(lesson.id, lesson.steps[step]!.id); render(<Player lesson={lesson} />); };
  const all = LESSONS.flatMap((l) => l.steps.flatMap((s, i) => (isAsk(s) ? [{ l, s, i }] : [])));
  const picture = () => document.querySelector(".lesson-picture");

  it("is not one that the idea before it has already shown", () => {
    for (const { l, s, i } of all) {
      const from = l.steps[lastShow(l, i)]!;
      if (s.panel && from.kind === "show") expect([from.panel, ...from.beats.map((b) => b.panel)], `${l.id} ${s.id}`).not.toContainEqual(s.panel);
    }
  });
  it("is there only when the reader needs it", () => {
    for (const { l, s, i } of all) {
      open(l, i);
      expect(Boolean(picture()), `${l.id} ${s.id}`).toBe(needsPicture(l, i));
      cleanup();
    }
  });
  it("a map that takes the click is always there", () => {
    for (const { l, s, i } of all) if (s.kind === "pick-page") expect(needsPicture(l, i), l.id).toBe(true);
  });
});

describe("the cases after the last step", () => {
  const diagram = () => document.querySelector("svg [data-node]");
  it("never repeat the diagram, and a case stands alone", () => {
    store.saveStep("rag", "end");
    render(<Player lesson={rag} />);
    expect(screen.getByText("Case 1 of 3")).toBeTruthy();
    expect(document.querySelector(".lesson-picture")).toBeNull();
    expect(diagram()).toBeNull();
  });
});

describe("watch, and then read", () => {
  /** A movement that ends when the test says so. */
  const movement = () => { let end = () => {}; const finished = new Promise<void>((ok) => { end = ok; }); const a = { playState: "running", finished, finish: () => { a.playState = "finished"; end(); } }; return a; };
  const words = () => document.querySelector<HTMLElement>("[data-say]")!;
  let running: ReturnType<typeof movement>[] = [], start = "";
  /** The picture begins to move when the next thought is there. */
  const moveNext = () => { start = words().textContent!; const a = movement(); running = [a]; return a; };
  beforeEach(() => { running = []; start = ""; Element.prototype.getAnimations = () => (words()?.textContent === start ? [] : running) as unknown as Animation[]; });
  afterEach(() => { delete (Element.prototype as Partial<Element>).getAnimations; });

  it("the words come when the picture stands still, and a screen reader does not wait", async () => {
    const user = userEvent.setup();
    store.saveStep("embed", "map");
    render(<Player lesson={embed} />);
    await waitFor(() => expect(words().hasAttribute("data-waits")).toBe(false));
    const a = moveNext();
    await user.click(button("Continue"));
    expect(words().hasAttribute("data-waits")).toBe(true);
    expect(words().textContent).toContain("gives back a list of numbers");
    const read = [...document.querySelectorAll(".lesson-thought [aria-live] > :not([aria-hidden])")].map((e) => e.textContent).join(" ");
    expect(read.split("gives back a list of numbers")).toHaveLength(2);
    expect(read).toContain("The picture: ");
    a.finish();
    await waitFor(() => expect(words().hasAttribute("data-waits")).toBe(false));
  });
  it("the first Enter ends the movement, and the next one goes on", async () => {
    const user = userEvent.setup();
    store.saveStep("embed", "map");
    render(<Player lesson={embed} />);
    await waitFor(() => expect(words().hasAttribute("data-waits")).toBe(false));
    moveNext();
    await user.keyboard("{Enter}");
    const here = words().textContent;
    await user.keyboard("{Enter}");
    expect(words().textContent).toBe(here);
    await waitFor(() => expect(words().hasAttribute("data-waits")).toBe(false));
    await user.keyboard("{Enter}");
    expect(words().textContent).not.toBe(here);
  });
  it("a reload comes back to the same thought, and going back does not lose it", async () => {
    const user = userEvent.setup();
    store.saveStep("embed", "map");
    render(<Player lesson={embed} />);
    await user.keyboard("{Enter}");
    const second = words().textContent;
    await user.keyboard("{Backspace}");
    cleanup();
    store.replaceAll(store.clean(JSON.parse(JSON.stringify(store.get())))!);
    render(<Player lesson={embed} />);
    expect(words().textContent).toBe(second);
    cleanup();
    store.saveStep("embed", "map", 30);
    render(<Player lesson={embed} />);
    expect(words().textContent).not.toBe("");
  });
  it("going back shows the thought at once", async () => {
    const user = userEvent.setup();
    store.saveStep("embed", "map");
    render(<Player lesson={embed} />);
    await user.keyboard("{Enter}");
    moveNext();
    await user.keyboard("{Backspace}");
    expect(words().hasAttribute("data-waits")).toBe(false);
  });
});

describe("the answers that the lessons count", () => {
  it("each question was asked as often as the lesson says", () => {
    for (const k of ["ship", "shipZero", "capital", "year", "lampAlone", "lampAgain", "none", "page", "wrong", "wrongRule"] as const)
      expect(Object.values(answers[k]).reduce((a: number, b) => a + (b ?? 0), 0), k).toBe(answers.runs);
  });
  it("tells the story that the lessons tell", () => {
    expect(answers.none["30 days"]).toBeGreaterThan(answers.runs / 2);
    expect(answers.page["14 days"]).toBeGreaterThan(answers.runs * 0.8);
    expect(answers.page["30 days"]).toBeGreaterThan(0);
    expect(Object.keys(answers.shipZero)).toEqual(["1 day"]);
    expect(answers.lampAlone).toEqual({ other: answers.runs });
    expect(piles(answers.wrongRule).none).toBeGreaterThan(piles(answers.wrong).none);
  });
});

describe("moving parts", () => {
  it("a dot leaves its pile only when the pile gets smaller", () => {
    const before = arrange([{ a: 3, b: 5 }]), after = arrange([{ a: 3, b: 5 }, { a: 6, b: 2 }]);
    expect(after.a!.slice(0, 3)).toEqual(before.a);
    expect(after.b).toEqual(before.b!.slice(0, 2));
    expect([...after.a!, ...after.b!].sort()).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
  });
  it("a moment without its own diagram keeps the last one", () => {
    const a: Pipe = { show: ["question"] }, b: Pipe = { show: ["question", "model"] };
    const lesson = { ...rag, steps: [{ id: "a", kind: "show" as const, title: "", keep: "", pipe: a, beats: [{ say: "", pic: "" }, { say: "", pic: "", pipe: b }] }, { id: "b", kind: "choice" as const, ask: "", options: [], ok: 0, miss: {}, hint: "", then: [], panelAfter: { p: "points" as const } }] };
    expect([pipeAt(lesson, 0, 0), pipeAt(lesson, 0, 1), pipeAt(lesson, 1, 0), pipeAt(lesson, 1, 1)]).toEqual([a, b, b, b]);
    expect([panelAt(lesson, 1, 0), panelAt(lesson, 1, 1)]).toEqual([undefined, { p: "points" }]);
    expect(lastShow(lesson, 1)).toBe(0);
  });
  it("the ride follows the drawn lines", () => {
    const { question, keyword } = layoutOf(["question", "meaning", "keyword", "model"], 720).at;
    const points = pointsOn(line(question!, keyword!));
    expect(points[0]).toEqual({ x: question!.x + question!.w / 2, y: question!.y });
    expect(points.at(-1)!.x).toBeCloseTo(keyword!.x - keyword!.w / 2);
    expect(points.at(-1)!.y).toBeCloseTo(keyword!.y);
  });
});

describe("drawing", () => {
  it("reads typed numbers", () => {
    expect([readNumber("0,5"), readNumber("1/2"), readNumber(" 4 "), readNumber(""), readNumber("1/0"), readNumber("x")]).toEqual([0.5, 0.5, 4, null, null, null]);
  });
  it("reads a comma between thousands only where the answer is large", () => {
    const bytes = { value: 147_456, unit: "bytes" };
    expect(["147,456", "147 456", "147,456 bytes", "147456"].map((t) => readNumber(t, bytes))).toEqual([147_456, 147_456, 147_456, 147_456]);
    expect([readNumber("1,000", { value: 1000 }), readNumber("0,375", { value: 0.375 }), readNumber("−0,755", { value: -0.755 })]).toEqual([1000, 0.375, -0.755]);
  });
  it("reads a number with its unit", () => {
    expect([readNumber("42.2%", { value: 42.2, unit: "%" }), readNumber("88.1 %", { value: 88.1 }), readNumber("9 Chunks", { value: 9, unit: "chunks" }), readNumber("%")]).toEqual([42.2, 88.1, 9, null]);
  });
  it.each([[343, false], [660, true], [724, false], [880, false]])("the boxes of every lesson fit side by side at %i wide", (width, short) => {
    for (const l of LESSONS) {
      const used = usedBoxes(l), { at, height } = layoutOf(used, width, short, true);
      const boxes = used.filter((n) => !(n === "search" && used.includes("meaning"))).map((n) => ({ n, ...at[n]! }));
      for (const b of boxes) {
        expect(b.x - b.w / 2, `${l.id} ${b.n}`).toBeGreaterThanOrEqual(-0.01);
        expect(b.x + b.w / 2, `${l.id} ${b.n}`).toBeLessThanOrEqual(width + 0.01);
        expect(b.y + b.h / 2, `${l.id} ${b.n}`).toBeLessThanOrEqual(height);
        for (const c of boxes) if (c.n !== b.n) expect(Math.abs(b.x - c.x) >= (b.w + c.w) / 2 || Math.abs(b.y - c.y) >= (b.h + c.h) / 2, `${l.id}: ${b.n} and ${c.n}`).toBe(true);
      }
      // A line between boxes in the same column or row is straight.
      for (const [a, b] of edges(used)) if (at[a]!.x === at[b]!.x || at[a]!.y === at[b]!.y) expect(line(at[a]!, at[b]!), `${a} to ${b}`).not.toContain("C");
    }
  });
  it("a missing box is one that comes later, and the single search is not missing next to the two that replace it", () => {
    const used = ["question", "search", "meaning", "keyword", "join", "model"] as const;
    expect(missing(["question", "search", "model"], [...used])).toEqual(["join"]);
    expect(missing(["question", "meaning", "model"], [...used])).toEqual(["keyword", "join"]);
    expect(missing([...used], [...used])).toEqual([]);
  });
});
