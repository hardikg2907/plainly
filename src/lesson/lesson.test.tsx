// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LESSONS } from "@/content/lessons";
import { rag } from "@/content/lessons/rag";
import type { AskStep, Lesson, Pipe } from "@/content/types";
import { WORDS } from "@/content/words";
import answers from "@/data/model.json";
import { data, rank } from "@/lib/search";
import * as store from "@/lib/store";
import { arrange, lastShow, looksBack, mixed, optionOrder, panelAt, pipeAt, readNumber } from "./logic";
import { EDGE, placeLabels } from "./panels/map-layout";
import { mapLabel, mapSize, PAD } from "./panels/map";
import { usedBoxes } from "./picture";
import { edges, layoutOf, line, missing, pointsOn } from "./pipe-layout";
import { Player } from "./player";
import { loadFile, SCENE_FILES, sceneName } from "./load";
import { loadAll } from "./load-all";
import { piles } from "./scenes/piles";

// These tests leave a result faster than a person can read it. seen.test.tsx covers the wait.
vi.mock("@/lesson/seen", async (real) => ({ ...(await real<typeof import("@/lesson/seen")>()), seen: () => true }));

beforeAll(loadAll);
globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} };
window.scrollTo = () => {};
beforeEach(() => store.replaceAll(store.empty()));
afterEach(cleanup);

const button = (name: string | RegExp) => screen.getByRole("button", { name });
const ask = () => document.getElementById("ask")!.textContent;
const LINK = /\[\[([a-z0-9-]+)(?:\|([^\]]+))?\]\]/g;
const first = rag.steps[0]!;
if (first.kind !== "show") throw new Error("a lesson starts with a show step");

describe("a lesson", () => {
  it("shows first, then asks, and goes back one beat at a time", async () => {
    const user = userEvent.setup();
    const view = render(<Player lesson={rag} />);
    expect(screen.queryByRole("textbox")).toBeNull();
    await user.click(button("Start"));
    expect(ask()).toBe(first.title);
    for (let i = 1; i < first.beats.length; i++) await user.keyboard("{Enter}");
    const lines = () => screen.getAllByRole("listitem").filter((li) => li.hasAttribute("data-line")).length;
    expect(lines()).toBe(first.beats.length);
    await user.keyboard("{Backspace}");
    expect(lines()).toBe(first.beats.length - 1);
    await user.click(button("Play again"));
    await user.click(button("Continue"));
    await user.click(button("Continue"));
    expect(ask()).toContain("gift wrapping");
    expect(store.get().lessons.rag?.step).toBe(2);

    await user.keyboard("h");
    expect(screen.getByText("Hint:")).toBeTruthy();
    await user.keyboard(String(optionOrder(rag, 1).indexOf(0) + 1));
    expect(screen.getByText("Not quite.")).toBeTruthy();
    expect(screen.getByText(/has not seen any help page/)).toBeTruthy();
    expect(document.activeElement).toBe(button("Continue"));
    // The picture plays next to the question, so the reader keeps their place.
    await user.click(button("Show the picture again"));
    expect(ask()).toContain("gift wrapping");
    expect(screen.getByText(`The picture again, 1 of ${first.beats.length}`)).toBeTruthy();
    await user.click(button("Stop the picture"));
    expect(screen.queryByText(/^The picture again/)).toBeNull();

    view.unmount();
    render(<Player lesson={rag} />);
    expect(ask()).toContain("gift wrapping");
  });

  it("orders items by click, with undo", async () => {
    const user = userEvent.setup();
    const lesson = LESSONS.find((l) => l.steps.some((s) => s.kind === "order"))!;
    const index = lesson.steps.findIndex((s) => s.kind === "order");
    const step = lesson.steps[index]!;
    if (step.kind !== "order") throw new Error("no order step");
    expect(mixed(step.items)).not.toEqual(step.items);
    store.saveStep(lesson.id, index + 1);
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
      if (step.kind === "choice") await user.keyboard(String(optionOrder(lesson, at).indexOf(step.ok) + 1));
      else if (step.kind === "order") { for (const item of step.items) await user.click(button(new RegExp(item))); await user.click(button("Check my order")); }
      else if (step.kind === "number") { await user.type(screen.getByRole("textbox"), String(step.value)); await user.click(button("Check")); }
      else { await user.click(screen.getByText("Choose from a list instead")); await user.click(button(/Session problems/)); }
      expect(screen.getByText("Yes, that is right."), step.ask).toBeTruthy();
      await user.click(button("Continue"));
    }
    expect(store.get().lessons[lesson.id]?.step).toBe(lesson.steps.length + 1);
  }, 20_000);
});

describe("the order of the options", () => {
  const choices = LESSONS.flatMap((l) => l.steps.flatMap((s, i) => (s.kind === "choice" ? [{ l, s, i, order: optionOrder(l, i) }] : [])));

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
      for (const place of [0, 1, 2, 3]) expect(places.filter((p) => p === place).length, `${chapter}, place ${place + 1} of ${places}`).toBeLessThanOrEqual(places.length / 2);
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
      store.saveStep(c.l.id, c.i + 1);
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
    expect(lesson.steps[0]!.kind).toBe("show");
    lesson.steps.forEach((s, i) => { if (s.kind !== "show") expect(lesson.steps[i - 1]!.kind, s.ask).toBe("show"); });
    const shows = lesson.steps.filter((s) => s.kind === "show");
    for (const s of shows.slice(0, -1)) { expect(s.beats.length, s.title).toBeGreaterThanOrEqual(2); expect(s.beats.length, s.title).toBeLessThanOrEqual(5); }
    expect(lesson.steps.length - shows.length).toBeGreaterThanOrEqual(3);
    expect(lesson.steps.at(-1)!.kind).toBe("show");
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
        const all = JSON.stringify(s);
        for (const m of all.matchAll(LINK)) expect(known.has(m[1]!), `${lesson.id}: ${s.ask} links ${m[1]}`).toBe(true);
        for (const [id, name] of names) if (name.test(textOf(s))) expect(known.has(id), `${lesson.id}: ${s.ask} uses ${id}`).toBe(true);
      }
    expect([...known].sort()).toEqual(WORDS.map((w) => w.id).sort());
  });

  it("every wrong option says why it is wrong", () => {
    for (const l of LESSONS) for (const s of l.steps) if (s.kind === "choice") expect(Object.keys(s.miss).map(Number), s.ask).toEqual(s.options.map((_, i) => i).filter((i) => i !== s.ok));
  });

  it("the picture of a question was shown before it", () => {
    for (const l of LESSONS) {
      const seen = new Set<string>();
      for (const s of l.steps) {
        if (s.kind === "show") { for (const b of s.beats) if (b.panel?.p === "scene") seen.add(`${b.panel.id} ${b.panel.at}`); }
        else if (s.panel?.p === "scene") expect(seen, s.ask).toContain(`${s.panel.id} ${s.panel.at}`);
      }
    }
  });

  it("every beat of a show step has a picture that exists, in order", async () => {
    for (const l of LESSONS) for (const s of l.steps) if (s.kind === "show") for (const b of s.beats) {
      expect(b.pic.length, b.say).toBeGreaterThan(10);
      expect(b.panel, b.say).toBeTruthy();
      if (b.panel?.p === "scene") expect((await loadFile(SCENE_FILES[b.panel.id])) as Record<string, unknown>, b.panel.id).toHaveProperty(sceneName(b.panel.id));
    }
  });

  it("a beat is short", () => {
    for (const l of LESSONS) for (const s of l.steps) if (s.kind === "show") for (const b of s.beats) {
      const text = b.say.replace(LINK, (_, id, t) => t ?? id);
      expect(text.length, text).toBeLessThanOrEqual(240);
      for (const sentence of text.split(/[.?!:]”? /)) expect(sentence.split(" ").length, sentence).toBeLessThanOrEqual(24);
    }
  });
});

describe("the old picture under a new question", () => {
  const title = "The last picture, to look back at";
  const open = (lesson: Lesson, step: number) => { store.saveStep(lesson.id, step + 1); render(<Player lesson={lesson} />); };

  it("says that it is there to look back at, and is quiet until the answer", async () => {
    const user = userEvent.setup();
    open(rag, 1);
    expect(screen.getByRole("complementary", { name: title }).querySelector(".look-back")).toBeTruthy();
    expect(screen.queryByText(/^A closer look/)).toBeNull();
    await user.keyboard("1");
    expect(screen.getByText(title)).toBeTruthy();
    expect(document.querySelector(".look-back")).toBeNull();
    await user.keyboard("{Backspace}");
    expect(screen.queryByText(title)).toBeNull();
  });
  it("does not touch a picture that the question brings, before or after the answer", async () => {
    const user = userEvent.setup();
    const all = LESSONS.flatMap((l) => l.steps.map((s, i) => ({ l, s, i })));
    const own = all.find(({ l, s, i }) => s.kind === "choice" && s.panel && !looksBack(l, i, 0))!;
    open(own.l, own.i);
    expect(screen.queryByText(title)).toBeNull();
    expect(document.querySelector(".look-back")).toBeNull();
    cleanup();
    const after = all.find(({ l, s, i }) => s.kind === "choice" && s.panelAfter && looksBack(l, i, 0))!;
    open(after.l, after.i);
    expect(screen.getByText(title)).toBeTruthy();
    await user.keyboard("1");
    expect(screen.queryByText(title)).toBeNull();
  });
  it("a map that takes the click is never an old picture", () => {
    for (const l of LESSONS) l.steps.forEach((s, i) => { if (s.kind === "pick-page") expect(looksBack(l, i, 0)).toBe(false); });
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
    const lesson = { ...rag, steps: [{ kind: "show" as const, title: "", keep: "", pipe: a, beats: [{ say: "", pic: "" }, { say: "", pic: "", pipe: b }] }, { kind: "choice" as const, ask: "", options: [], ok: 0, miss: {}, hint: "", then: [], panelAfter: { p: "points" as const } }] };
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
  it.each([[320, false], [335, false], [343, false], [361, false], [380, false], [398, false], [600, false], [640, false], [655, true], [658, true], [660, false], [724, false], [880, false]])("keeps map labels apart at %i wide, in a low window: %s", (width, short) => {
    const { W: w, H: h, size, narrow } = mapSize(width, short);
    data.questions.forEach((q, i) => {
      if (q.kind !== "plain") return;
      const scored = new Set(rank("meaning", i).slice(0, 3).map((x) => x.page));
      const at = ([x, y]: [number, number]) => ({ x: PAD + x * (w - 2 * PAD), y: PAD + y * (h - 2 * PAD) });
      const dots = data.pages.filter((p) => data.map.pages[p.id]).map((p) => ({ id: p.id, ...at(data.map.pages[p.id]!), text: scored.has(p.id) ? `${mapLabel(p.id, narrow)} 0.00` : mapLabel(p.id, narrow) }));
      const boxes = placeLabels([...dots, { id: "", ...at(data.map.questions[String(q.id)]!), text: "The question" }], w, h, size).map((l) => [l.id, ...l.box] as const);
      const clashes = boxes.flatMap((a, n) => boxes.slice(n + 1).filter((b) => a[1] < b[3] && b[1] < a[3] && a[2] < b[4] && b[2] < a[4]).map((b) => `${q.question}: ${a[0]} / ${b[0]}`));
      expect(clashes).toEqual([]);
      expect(boxes.filter((b) => b[1] === b[3])).toEqual([]);
      expect(boxes.filter((b) => b[1] < EDGE || b[3] > w - EDGE).map((b) => b[0])).toEqual([]);
    });
  });
});
