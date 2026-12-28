// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { CHAPTERS, LESSONS } from "@/content/lessons";
import * as store from "@/lib/store";
import Home from "@/views/home";
import { PICTURES } from "./pictures";
import { STAIRS } from "./stairs.data";

beforeEach(() => { vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener() {}, removeEventListener() {} })); store.replaceAll(store.empty()); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it("has a picture for every chapter, and a layer for every lesson", () => {
  expect(Object.keys(PICTURES)).toEqual(CHAPTERS.map((c) => c.id));
  STAIRS.forEach((s, i) => expect(s.below).toBe(STAIRS.slice(0, i).reduce((n, x) => n + x.lessons.length, 0)));
});

it("sends a new reader to the first lesson, and another reader to the next one", () => {
  render(<Home />);
  expect(screen.getByRole("link", { name: "Start the first lesson" }).getAttribute("href")).toBe(`/lesson/${LESSONS[0]!.id}`);
  cleanup();
  store.replaceAll({ ...store.empty(), lessons: { [LESSONS[0]!.id]: { step: "page", done: "2026-12-22" } } });
  render(<Home />);
  expect(screen.getByRole("link", { name: `Continue with ${LESSONS[1]!.title}` }).getAttribute("href")).toBe(`/lesson/${LESSONS[1]!.id}`);
  expect(screen.getAllByRole("link", { name: /1 of \d+ finished/ })).not.toHaveLength(0);
});

it("moves the 50 answers when the model gets the page, and back again", async () => {
  render(<Home />);
  const flip = screen.getByRole("switch"), right = () => document.querySelectorAll(".answers-stage [data-right]").length;
  expect(right()).toBe(7);
  await userEvent.click(flip);
  expect(right()).toBe(46);
  expect(new Set([...document.querySelectorAll<HTMLElement>(".answers-stage span")].map((x) => x.style.transform)).size).toBe(50);
  await userEvent.click(flip);
  expect(right()).toBe(7);
});
