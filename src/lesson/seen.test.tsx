// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { Cases } from "@/components/cases";
import { CHECKS } from "@/content/all-checks";
import { LESSONS } from "@/content/lessons";
import type { AskStep, Lesson } from "@/content/types";
import { drillOf } from "@/content/drills";
import type { OfKind } from "@/drills/kinds";
import Numbers from "@/drills/numbers";
import { ROUNDS } from "@/follow/rounds";
import { Talk } from "@/follow/talk";
import * as store from "@/lib/store";
import { loadAll } from "./load-all";
import { mixed } from "./logic";
import { placeName } from "./option";
import { Player } from "./player";
import { MOMENT } from "./seen";
import { LETTERS } from "./step";
import { ORDERED } from "./ordered.fixture";

beforeAll(loadAll);
globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} };
window.scrollTo = () => {};
let late = 0;
const real = performance.now.bind(performance);
/** Lets the reader look at the result. The clock itself runs slowly, so a busy machine can’t let the moment pass. */
const read = () => { late += MOMENT; };
beforeEach(() => { store.replaceAll(store.empty()); vi.spyOn(performance, "now").mockImplementation(() => real() / 100 + late); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

const button = (name: string | RegExp) => screen.getByRole("button", { name });
const part = () => document.getElementById("ask")!.textContent;
const result = () => screen.queryByText(/^(Not quite|Yes, that is right)\.$/)?.textContent;
/** Opens the first question of this kind. */
function open<K extends AskStep["kind"]>(kind: K) {
  const lesson = kind === "order" ? ORDERED : LESSONS.find((l) => l.steps.some((s) => s.kind === kind)) as Lesson;
  const at = lesson.steps.findIndex((s) => s.kind === kind);
  store.saveStep(lesson.id, lesson.steps[at]!.id);
  render(<Player lesson={lesson} />);
  return lesson.steps[at] as Extract<AskStep, { kind: K }>;
}

describe("the order question", () => {
  const keys = (items: string[], want: string[]) => want.map((i) => LETTERS[mixed(items).indexOf(i)]!.toLowerCase()).join("");

  it("shows letters for the keys and places for the order, so that nobody mixes them up", async () => {
    const user = userEvent.setup();
    const step = open("order"), all = mixed(step.items);
    const signs = () => all.map((i) => button(new RegExp(i)).textContent!.replace(i, ""));
    expect(signs()).toEqual(LETTERS.slice(0, all.length));
    // A number key still works, for a reader who knows it.
    await user.keyboard("b1");
    expect(signs()).toEqual(["2nd", "1st", ...LETTERS.slice(2, all.length)]);
  });

  it("shows the result after Enter on the page, and Enter goes on only when the reader had time to see it", async () => {
    const user = userEvent.setup();
    const step = open("order"), title = part();
    await user.keyboard(keys(step.items, step.items));
    await user.keyboard("{Enter}");
    expect([part(), result()]).toEqual([title, "Yes, that is right."]);
    await user.keyboard("{Enter}");
    expect(part()).toBe(title);
    read();
    await user.keyboard("{Enter}");
    expect(part()).not.toBe(title);
  });

  it("sends the order with Enter while the last chosen item has the focus", async () => {
    const user = userEvent.setup();
    const step = open("order");
    for (const item of step.items) await user.click(button(new RegExp(item)));
    await user.keyboard("{Enter}");
    expect(result()).toBe("Yes, that is right.");
  });

  it("sends the order with Enter after Undo and a number key", async () => {
    const user = userEvent.setup();
    const step = open("order");
    for (const item of step.items) await user.click(button(new RegExp(item)));
    await user.click(button("Undo"));
    await user.keyboard(keys(step.items, step.items.slice(-1)));
    await user.keyboard("{Enter}");
    expect(result()).toBe("Yes, that is right.");
  });

  it("says how many items are missing, and shows a wrong order next to the right one", async () => {
    const user = userEvent.setup();
    const step = open("order"), wrong = [...step.items].reverse();
    for (const item of wrong.slice(0, -2)) await user.click(button(new RegExp(item)));
    await user.keyboard("{Enter}");
    expect(screen.getByRole("alert").textContent).toBe("Choose 2 more, then check your order.");
    await user.click(button(new RegExp(wrong.at(-2)!)));
    await user.click(button("Check my order"));
    expect(screen.getByRole("alert").textContent).toBe("Choose 1 more, then check your order.");
    expect(result()).toBeUndefined();
    await user.click(button(new RegExp(wrong.at(-1)!)));
    expect(screen.queryByRole("alert")).toBeNull();
    await user.dblClick(button("Check my order"));
    expect(result()).toBe("Not quite.");
    // One list in the right order, and each line says where the reader had it.
    const lines = within(screen.getByRole("list", { name: "The right order" })).getAllByRole("listitem").map((li) => li.textContent);
    expect(lines).toEqual(step.items.map((item, i) => `${placeName(i + 1)}${item}${wrong[i] === item ? "you had this" : `you had it ${placeName(wrong.indexOf(item) + 1)}`}`));
    expect(new Set(lines).size).toBe(step.items.length);
  });
});

describe("a result stays until the reader had time to see it", () => {
  /** What the browser does while Enter is down: each repeat also clicks the focused button. */
  const hold = () => { for (let i = 0; i < 4; i++) { late += 400; if (fireEvent.keyDown(document.activeElement!, { key: "Enter", repeat: true })) fireEvent.click(document.activeElement!); } };

  it("in a choice", async () => {
    const user = userEvent.setup();
    open("choice");
    const title = part();
    await user.keyboard("1");
    hold();
    await user.keyboard("{Enter}");
    expect([part(), Boolean(result())]).toEqual([title, true]);
    read();
    await user.keyboard("{Enter}");
    expect(part()).not.toBe(title);
  });

  it("in a number question, which Enter also sends from outside the field", async () => {
    const user = userEvent.setup();
    open("number");
    const title = part();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("alert").textContent).toMatch(/Type a number/);
    await user.type(screen.getByRole("textbox"), "7");
    (document.activeElement as HTMLElement).blur();
    await user.keyboard("{Enter}{Enter}");
    hold();
    expect([part(), Boolean(result())]).toEqual([title, true]);
  });

  it("in a case", async () => {
    const user = userEvent.setup();
    const onNext = vi.fn();
    const props = { cases: CHECKS.embed!.slice(0, 3), at: 0, onPick: () => {}, onNext, button: "Next case" };
    const view = render(<Cases {...props} picks={[]} />);
    view.rerender(<Cases {...props} picks={[0]} />);
    await user.click(button("Next case"));
    hold();
    expect(onNext).not.toHaveBeenCalled();
    read();
    await user.click(button("Next case"));
    expect(onNext).toHaveBeenCalledTimes(1);
  });

  it("in a follow-up question", async () => {
    const user = userEvent.setup();
    const lesson = LESSONS.find((l) => ROUNDS[l.id])!;
    store.saveRound(lesson.id, { step: 1 });
    render(<Talk lesson={lesson} round={await ROUNDS[lesson.id]!()} />);
    const title = part();
    await user.keyboard("1{Enter}");
    hold();
    expect(part()).toBe(title);
    read();
    await user.click(button("Next question"));
    expect(part()).not.toBe(title);
  });

  it("in a drill with calculations", async () => {
    const user = userEvent.setup();
    const drill = drillOf("size-and-cost") as OfKind<"numbers">;
    render(<Numbers drill={drill} />);
    await user.type(screen.getByRole("textbox"), `${drill.parts[0]!.value}{Enter}`);
    await user.keyboard("{Enter}");
    hold();
    expect(part()).toBe(drill.parts[0]!.ask);
    read();
    await user.keyboard("{Enter}");
    expect(part()).toBe(drill.parts[1]!.ask);
  });
});
