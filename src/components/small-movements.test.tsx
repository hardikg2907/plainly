// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { LESSON_LIST } from "@/content/outline";
import { dismiss, notify } from "@/lib/notice";
import { empty, get, replaceAll } from "@/lib/store";
import { freshLesson, readSeen, writeSeen } from "@/progress/seen";
import Home from "@/views/course";
import Practice from "@/views/practice";
import { Notices } from "./notices";
import Tips from "./tips";

globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} };
const done = (...ids: string[]) => replaceAll({ ...empty(), lessons: Object.fromEntries(ids.map((id) => [id, { step: "", done: "2026-12-24" }])) });
const [a, b, c] = LESSON_LIST.map((l) => l.id) as [string, string, string];
const wait = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });
beforeEach(() => { localStorage.clear(); replaceAll(empty()); });
afterEach(() => { cleanup(); vi.useRealTimers(); });

it("draws one check mark and rolls one number, only in the first visit after a lesson", () => {
  done(a);
  writeSeen({ finished: 1, remembered: 0, lessons: [a] });
  done(a, b);
  const { container, unmount } = render(<Home id="" />);
  expect(container.querySelectorAll(".new-check")).toHaveLength(1);
  const count = container.querySelectorAll<HTMLElement>(".new-count");
  // The old number is not in the text, so a screen reader gets one number.
  expect([...count].map((e) => [e.dataset.old, e.textContent])).toEqual([["1", "2"]]);
  unmount();
  const again = render(<Home id="" />).container;
  expect(again.querySelectorAll(".new-check, .new-count")).toHaveLength(0);
});

it("finds the new lesson only when there is one", () => {
  expect(freshLesson(get(), readSeen())).toBeUndefined();
  done(a);
  expect(freshLesson(get(), readSeen())?.id).toBe(a);
  done(a, b, c);
  expect(freshLesson(get(), { finished: 1, remembered: 0, lessons: [a] })).toBeUndefined();
  // Saved before the lessons were a part of it.
  localStorage.setItem("plainly.seen", '{"finished":2,"remembered":0}');
  expect(freshLesson(get(), readSeen())).toBeUndefined();
  localStorage.setItem("plainly.seen", '{"finished":2,"remembered":0,"lessons":[1,"rag",null]}');
  expect(readSeen().lessons).toEqual(["rag"]);
});

it("fades a filtered list in, but not the list that comes with the page", () => {
  const { container } = render(<Practice />);
  expect(container.querySelector(".animate-quick")).toBeNull();
  const button = screen.getByRole("button", { name: /^Numbers/ });
  fireEvent.click(button);
  expect(container.querySelector(".animate-quick")).toBeTruthy();
  expect(button.isConnected).toBe(true);
});

it("lets a message leave, and a new one takes its place at once", () => {
  vi.useFakeTimers();
  render(<Notices />);
  act(() => notify("One"));
  act(dismiss);
  expect(screen.getByText("One").hasAttribute("inert")).toBe(true);
  act(() => notify("Two"));
  wait(200);
  expect(screen.queryByText("One")).toBeNull();
  expect(screen.getByText("Two").hasAttribute("inert")).toBe(false);
  wait(4850);
  expect(screen.getByText("Two").hasAttribute("inert")).toBe(true);
  wait(120);
  expect(screen.queryByText("Two")).toBeNull();
});

it("waits for the first tooltip, and shows the next one at once until the reader presses something", () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
  render(<><Tips /><button type="button" data-tip="Theme"><i data-testid="inside" /></button><button type="button" data-tip="Settings" /><p>Text</p></>);
  const [theme, settings] = screen.getAllByRole("button") as [HTMLElement, HTMLElement];
  const shown = () => document.querySelector("[data-slot=tooltip-content]")?.textContent;
  fireEvent.pointerOver(theme);
  wait(200);
  fireEvent.pointerOver(screen.getByTestId("inside"));
  expect(shown()).toBeUndefined();
  wait(350);
  expect(shown()).toContain("Theme");
  fireEvent.pointerOver(settings);
  wait(1);
  expect(shown()).toContain("Settings");
  // Over the gap between two buttons, and back within a moment.
  fireEvent.pointerOver(screen.getByText("Text"));
  wait(150);
  expect(shown()).toBeUndefined();
  fireEvent.pointerOver(theme);
  wait(1);
  expect(shown()).toContain("Theme");
  fireEvent.pointerDown(theme);
  expect(shown()).toBeUndefined();
  fireEvent.pointerOver(settings);
  wait(1);
  expect(shown()).toBeUndefined();
});
