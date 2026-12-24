// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { rag } from "@/content/lessons/rag";
import { data, rank } from "@/lib/search";
import * as store from "@/lib/store";
import { mixed, readNumber } from "./logic";
import { placeLabels } from "./panels/map-layout";
import { mapLabel } from "./panels/map";
import { edges, line, NARROW, WIDE } from "./pipe-layout";
import { Player } from "./player";

globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} };
window.scrollTo = () => {};
beforeEach(() => store.replaceAll(store.empty()));
afterEach(cleanup);

const button = (name: string | RegExp) => screen.getByRole("button", { name });
const ask = () => document.getElementById("ask")!.textContent;

describe("a lesson", () => {
  it("takes a wrong answer, a right answer, a hint, back and a reload", async () => {
    const user = userEvent.setup();
    const view = render(<Player lesson={rag} />);
    await user.click(button("I don’t know yet"));
    expect(ask()).toContain("30 days");

    await user.keyboard("1");
    expect(screen.getByText("✕ Not quite.")).toBeTruthy();
    expect(document.activeElement).toBe(button("Continue"));
    await user.keyboard("{Enter}");

    await user.keyboard("h");
    expect(screen.getByText(/The model can read whatever you send it/)).toBeTruthy();
    await user.keyboard("2");
    expect(screen.getByText("✓ Yes, that is right.")).toBeTruthy();
    await user.click(button("Continue"));
    expect(store.get().lessons.rag?.step).toBe(3);

    await user.keyboard("{Backspace}");
    expect(ask()).toContain("simplest way");
    expect(screen.getByText("✓ Yes, that is right.")).toBeTruthy();

    view.unmount();
    render(<Player lesson={rag} />);
    expect(ask()).toContain("simplest way");
  });

  it("orders items by click, with undo", async () => {
    const user = userEvent.setup();
    const index = rag.steps.findIndex((s) => s.kind === "order");
    const step = rag.steps[index]!;
    if (step.kind !== "order") throw new Error("no order step");
    expect(mixed(step.items)).not.toEqual(step.items);
    store.saveStep("rag", index + 1);
    render(<Player lesson={rag} />);
    await user.click(button(new RegExp(step.items[1]!)));
    await user.click(button("Undo"));
    for (const item of step.items) await user.click(button(new RegExp(item)));
    await user.click(button("Check my order"));
    expect(screen.getByText("✓ Yes, that is right.")).toBeTruthy();
  });

  it("finishes, and saves the start and end answers", async () => {
    const user = userEvent.setup();
    store.saveStep("rag", rag.steps.length + 1, "My first guess");
    render(<Player lesson={rag} />);
    await user.type(screen.getByRole("textbox"), "I would search the pages first.");
    await user.click(button("Compare with a strong answer"));
    expect(screen.getByText("I would search the pages first.")).toBeTruthy();
    const boxes = screen.getAllByRole("checkbox", { name: /Said now/ });
    await user.click(boxes[0]!);
    await user.click(boxes[1]!);
    await user.click(button("Finish the lesson"));
    expect(screen.getByText("Lesson finished.")).toBeTruthy();
    const marks = store.get().marks.rag!;
    expect(marks.map((m) => [m.kind, m.got, m.text])).toEqual([["start", 0, "My first guess"], ["lesson", 2, "I would search the pages first."]]);
    expect(store.get().lessons.rag?.done).toBeTruthy();
  });
});

describe("drawing", () => {
  it("reads typed numbers", () => {
    expect([readNumber("0,5"), readNumber("1/2"), readNumber(" 4 "), readNumber(""), readNumber("1/0"), readNumber("x")]).toEqual([0.5, 0.5, 4, null, null, null]);
  });
  it("draws a straight line between boxes that are one above the other", () => {
    for (const layout of [WIDE, NARROW]) {
      for (const [a, b] of edges(["question", "pages", "cut", "meaning", "keyword", "join", "prompt", "model", "answer", "test"], layout.at))
        if (layout.at[a].x === layout.at[b].x) expect(line(layout.at[a], layout.at[b])).not.toContain("C");
    }
  });
  it.each([[640, 290, 13], [340, 400, 11.5]])("keeps map labels apart at %i wide", (w, h, size) => {
    data.questions.forEach((q, i) => {
      if (q.kind !== "plain") return;
      const scored = new Set(rank("meaning", i).slice(0, 3).map((x) => x.page));
      const at = ([x, y]: [number, number]) => ({ x: 14 + x * (w - 28), y: 14 + y * (h - 28) });
      const dots = data.pages.filter((p) => data.map.pages[p.id]).map((p) => ({ id: p.id, ...at(data.map.pages[p.id]!), text: scored.has(p.id) ? `${mapLabel(p.id, w < 500)} 0.00` : mapLabel(p.id, w < 500) }));
      const boxes = placeLabels([...dots, { id: "", ...at(data.map.questions[String(q.id)]!), text: "The question" }], w, h, size).map((l) => [l.id, ...l.box] as const);
      const clashes = boxes.flatMap((a, n) => boxes.slice(n + 1).filter((b) => a[1] < b[3] && b[1] < a[3] && a[2] < b[4] && b[2] < a[4]).map((b) => `${q.question}: ${a[0]} / ${b[0]}`));
      expect(clashes).toEqual([]);
      expect(boxes.filter((b) => b[1] === b[3])).toEqual([]);
    });
  });
});
