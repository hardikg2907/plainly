// @vitest-environment jsdom
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, afterEach, beforeEach, expect, it } from "vitest";
import { LESSONS } from "@/content/lessons";
import { lesson as rag } from "@/content/lessons/rag";
import * as store from "@/lib/store";
import LessonView from "@/views/lesson";
import { endsPart, partList } from "./parts";
import { loadAll } from "./load-all";
import { nameAt } from "./place";

beforeAll(loadAll);
globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} };
window.scrollTo = () => {};
const parts = partList(rag), key = `l-${rag.question}`;
const saved = (step: number, more: Partial<store.Progress> = {}) => store.replaceAll({ ...store.empty(), lessons: { rag: { step: nameAt(rag, step), done: null } }, ...more });
const ask = () => document.getElementById("ask")!.textContent;
const openList = async (user: ReturnType<typeof userEvent.setup>) => { await user.click(screen.getByRole("button", { name: "What you have read" })); return screen.findByRole("dialog", { name: "What you have read" }); };
beforeEach(() => { store.replaceAll(store.empty()); history.replaceState(null, "", "/lesson/rag"); });
afterEach(cleanup);

it("Escape closes the lesson, and with an open list it closes only the list", async () => {
  const user = userEvent.setup();
  saved(parts[1]!.step);
  render(<LessonView id="rag" />);
  await openList(user);
  await user.keyboard("{Escape}");
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(location.pathname).toBe("/lesson/rag");
  await user.keyboard("{Escape}");
  expect(location.pathname).toBe("/chapter/search");
});

it("opens a part that the reader has seen, and keeps the furthest place", async () => {
  const user = userEvent.setup();
  const far = parts[2]!.step;
  saved(far);
  render(<LessonView id="rag" />);
  const list = within(await openList(user));
  expect(list.getByRole("button", { current: "step" }).textContent).toContain(parts[2]!.title);
  await user.click(list.getByRole("button", { name: new RegExp(parts[0]!.title) }));
  expect(ask()).toBe(parts[0]!.title);
  expect(document.activeElement).toBe(document.getElementById("ask"));
  expect(store.get().lessons.rag!.step).toBe(nameAt(rag, far));
  expect(screen.getByRole("progressbar").getAttribute("aria-valuetext")).toMatch(/^Part 1 of/);
  // The way forward again is one press.
  await user.click(within(await openList(user)).getByRole("button", { name: new RegExp(parts[2]!.title) }));
  expect(ask()).toBe(parts[2]!.title);
});

it("does not open a part that the reader has not seen, and says why", async () => {
  const user = userEvent.setup();
  saved(parts[1]!.step);
  render(<LessonView id="rag" />);
  const list = within(await openList(user));
  expect(list.queryByRole("button", { name: new RegExp(parts[3]!.title) })).toBeNull();
  expect(list.getByText(parts[3]!.title).closest("li")!.textContent).toContain("closed");
  expect(list.getByText(/opens when you have done the parts before it/)).toBeTruthy();
  const segments = [...document.querySelectorAll<HTMLElement>(".lesson-count button")];
  expect(segments).toHaveLength(parts.length);
  await user.keyboard("{Escape}");
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  await user.click(segments[3]!);
  expect(ask()).toBe(parts[1]!.title);
  await user.click(segments[0]!);
  expect(ask()).toBe(parts[0]!.title);
});

it("keeps the answered cases on a jump", async () => {
  const user = userEvent.setup();
  saved(rag.steps.length + 1, { drafts: { [key]: { day: "2026-12-24", stage: "cases", text: "My words", set: 0, picks: [0, 1], at: 1 } } });
  render(<LessonView id="rag" />);
  expect(screen.getByText("Case 2 of 3")).toBeTruthy();
  await user.click(within(await openList(user)).getByRole("button", { name: new RegExp(parts[0]!.title) }));
  await user.click(within(await openList(user)).getByRole("button", { name: /The three cases/ }));
  expect(screen.getByText("Case 1 of 3")).toBeTruthy();
  expect(store.get().drafts[key]).toMatchObject({ text: "My words", picks: [0, 1] });
});

it("opens every part of a finished lesson, and leads to the lessons next to it", async () => {
  const user = userEvent.setup();
  store.replaceAll({ ...store.empty(), lessons: { rag: { step: "", done: "2026-12-20" } }, marks: { [rag.question]: [{ day: "2026-12-20", got: 3, of: 3, kind: "lesson", text: "Old words", cases: true }] } });
  render(<LessonView id="rag" />);
  const list = within(await openList(user));
  expect(list.getAllByRole("button").filter((b) => b.closest("ol"))).toHaveLength(parts.length);
  expect(list.getByRole("link", { name: /^Previous lesson/ }).getAttribute("href")).toBe("/lesson/model");
  expect(list.getByRole("link", { name: /^Next lesson/ }).getAttribute("href")).toBe("/lesson/embed");
  await user.click(list.getByRole("button", { name: /The three cases/ }));
  expect(screen.getByText("Case 1 of 3")).toBeTruthy();
  expect(store.get().lessons.rag!.done).toBe("2026-12-20");
});

it("keeps the parts closed on the day when the question is back", async () => {
  const user = userEvent.setup();
  store.replaceAll({ ...store.empty(), lessons: { rag: { step: "", done: "2026-12-20" } }, due: { [rag.question]: { day: "2026-12-22", gap: 0 } } });
  render(<LessonView id="rag" />);
  const list = within(await openList(user));
  expect(list.queryAllByRole("button").filter((b) => b.closest("ol"))).toHaveLength(0);
  expect(list.getByText(/closed until you have answered/)).toBeTruthy();
});

it("shows the thoughts of this part that the reader has read, and opens one of them", async () => {
  const user = userEvent.setup();
  saved(1);
  render(<LessonView id="rag" />);
  await user.keyboard("{Enter}");
  const thoughts = async () => within(within(await openList(user)).getByRole("list", { name: "The thoughts of this part" })).getAllByRole("button");
  expect(await thoughts()).toHaveLength(2);
  await user.click((await screen.findByRole("list", { name: "The thoughts of this part" })).querySelector("button")!);
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(document.querySelector("[data-say]")!.textContent!.length).toBeGreaterThan(10);
  expect(await thoughts()).toHaveLength(1);
});

it("has no button for the whole system in a lesson that never draws it", () => {
  render(<LessonView id="tune" />);
  expect(screen.queryByRole("button", { name: "The whole system" })).toBeNull();
});
it("shows the whole system over the lesson, and gives the focus back", async () => {
  const user = userEvent.setup();
  saved(parts[1]!.step);
  render(<LessonView id="rag" />);
  const open = screen.getByRole("button", { name: "The whole system" });
  await user.click(open);
  await screen.findByRole("dialog", { name: "The whole system" });
  // A key for the lesson does nothing while the panel is open.
  const title = ask();
  await user.keyboard("{ArrowLeft}");
  expect(ask()).toBe(title);
  await user.keyboard("{Escape}");
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(document.activeElement).toBe(open);
  expect(location.pathname).toBe("/lesson/rag");
});

it("knows which step ends a part", () => {
  for (const lesson of LESSONS) {
    const ends = [0, ...lesson.steps.map((_, i) => i + 1)].filter((step) => endsPart(lesson, step));
    // The cases are one more part, and their own screen says when it ends.
    expect(ends, lesson.id).toHaveLength(partList(lesson).length - 1);
  }
});
