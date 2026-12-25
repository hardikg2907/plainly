// @vitest-environment jsdom
import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Suspense } from "react";
import { beforeAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { round as embedRound } from "@/content/follow/embed";
import { round } from "@/content/follow/rag";
import { CHAPTERS, LESSONS, lessonOf } from "@/content/lessons";
import { questionOf } from "@/content/questions";
import { Done } from "@/lesson/done";
import { addDays, dayKey } from "@/lib/dates";
import * as store from "@/lib/store";
import { finished, remembered } from "@/progress/logic";
import { doneOn } from "@/streak/done-on";
import { forgetShown, markShown } from "@/streak/shown";
import FollowView from "@/views/follow";
import LessonView from "@/views/lesson";
import Interview from "@/views/interview";
import Practice from "@/views/practice";
import QuestionView from "@/views/question";
import { asText } from "./end";
import { momentOf, roundState } from "./logic";
import { ROUNDS } from "./rounds";
import { loadAll } from "@/lesson/load-all";

// These tests leave a result faster than a person can read it. seen.test.tsx covers the wait.
vi.mock("@/lesson/seen", async (real) => ({ ...(await real<typeof import("@/lesson/seen")>()), seen: () => true }));

beforeAll(loadAll);
globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} };
window.scrollTo = () => {};
Element.prototype.scrollIntoView = () => {};

const TODAY = dayKey(), BEFORE = addDays(TODAY, -3), rag = lessonOf("rag")!;
const start = (more: Partial<store.Progress> = {}) => store.replaceAll({ ...store.empty(), started: BEFORE, activeDays: [BEFORE], lessons: { rag: { step: "", done: BEFORE } }, due: { rag: { day: addDays(TODAY, 2), gap: 0 } }, ...more });
const open = (id = "rag") => act(async () => render(<Suspense><FollowView id={id} /></Suspense>));
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const ask = () => document.getElementById("ask")!.textContent;
const wrong = (i: number) => (round[i]!.ok + 1) % 3;

beforeEach(() => { start(); forgetShown(); });
afterEach(cleanup);

describe("a follow-up round", () => {
  it("plays with the keyboard, explains a wrong reply and ends with all three strong replies", async () => {
    const user = userEvent.setup();
    await open();
    expect(document.title).toBe("Follow-up: RAG basics · Plainly");
    expect(ask()).toBe(round[0].ask);
    expect(screen.getByText("Your answer so far").nextSibling!.textContent).toBe(questionOf("rag").parts[1]!.text);
    expect(screen.queryByRole("list", { name: "Three replies" })).toBeNull();
    await user.keyboard("{Enter}");
    expect(within(screen.getByRole("list", { name: "Three replies" })).getAllByRole("button")).toHaveLength(3);
    expect(document.activeElement?.id).toBe("replies");
    await user.keyboard(String(round[0].ok + 1));
    expect(document.activeElement).toBe(button("Next question"));
    expect(screen.getByRole("region", { name: "How to say it" }).textContent).toContain(round[0].strong);

    await user.keyboard("{Enter}");
    // The reader chose the strong reply, so the words are theirs.
    expect(screen.getByText("You said").nextSibling!.textContent).toBe(round[0].options[round[0].ok]!.text);
    expect(document.activeElement?.id).toBe("ask");
    await user.keyboard(String(wrong(1) + 1));
    const live = document.querySelector("[aria-live] > div")!;
    expect(live.textContent).toContain("Not quite.");
    expect(live.textContent).toContain(round[1].options[wrong(1)]!.why);
    await user.keyboard("{Enter}");
    expect(screen.queryByText("You said")).toBeNull();
    expect(screen.getByText("A strong reply").nextSibling!.textContent).toBe(round[1].options[round[1].ok]!.text);

    await user.keyboard("{Enter}");
    await user.keyboard(String(round[2].ok + 1));
    await user.click(button("See all three"));
    expect(ask()).toBe("You chose 2\u00a0of\u00a03 strong replies.");
    for (const f of round) { expect(screen.getByText(f.ask)).toBeTruthy(); expect(screen.getByText(f.strong)).toBeTruthy(); }
    await user.click(button("Copy all three"));
    expect(await screen.findByText("Copied.")).toBeTruthy();
    expect(await navigator.clipboard.readText()).toBe(asText(round));
  });

  it("goes back one screen at a time, and an answered question stays answered", async () => {
    const user = userEvent.setup();
    await open();
    await user.keyboard("{Enter}1{Enter}");
    expect(ask()).toBe(round[1].ask);
    await user.keyboard("{Backspace}");
    expect(button("Next question")).toBeTruthy();
    await user.keyboard("{ArrowLeft}");
    expect(button("Continue")).toBeTruthy();
    expect(button("Back").hasAttribute("disabled")).toBe(true);
    await user.keyboard("{Enter}2");
    expect(store.get().rounds.rag!.picks).toEqual([0]);
  });

  it("opens at the same place after a reload", async () => {
    // The moment plays once, so it is the only thing that a reload takes away.
    markShown();
    const user = userEvent.setup();
    await open();
    for (const key of ["{Enter}", "2", "{Enter}", "3", "{Enter}", "{Enter}", "1", "{Enter}"]) {
      await user.keyboard(key);
      const before = document.querySelector("main")!.textContent;
      // What a new tab reads.
      store.replaceAll(store.clean(JSON.parse(localStorage.getItem("plainly.v1")!))!);
      cleanup();
      await open();
      expect(document.querySelector("main")!.textContent, key).toBe(before);
    }
  });

  it("counts as study, and changes neither what is finished nor what is remembered", async () => {
    const before = store.get(), user = userEvent.setup();
    await open();
    await user.keyboard("{Enter}2{Enter}3{Enter}{Enter}1");
    const after = store.get();
    expect(after.rounds.rag!.days).toEqual([{ day: TODAY, got: 3 }]);
    expect([finished(after), remembered(after)]).toEqual([finished(before), remembered(before)]);
    expect([after.lessons, after.marks, after.due, after.drills]).toEqual([before.lessons, before.marks, before.due, before.drills]);
    expect(after.activeDays).toEqual([BEFORE, TODAY]);
  });

  it("starts again without losing the last result", async () => {
    start({ rounds: { rag: { step: 6, picks: [1, 2, 0], days: [{ day: BEFORE, got: 3 }] } } });
    const user = userEvent.setup();
    await open();
    await user.click(button("Do the round again"));
    expect(ask()).toBe(round[0].ask);
    expect(store.get().rounds.rag!.days).toEqual([{ day: BEFORE, got: 3 }]);
  });

  it("shows the moment of the study day once, and leads from it to the replies", async () => {
    const user = userEvent.setup();
    start({ rounds: { rag: { step: 5, picks: [0, 0], days: [] } } });
    await open();
    await user.keyboard("1{Enter}");
    expect(screen.getByRole("region", { name: "Study days" })).toBeTruthy();
    await user.click(button("Read the three replies"));
    expect(document.activeElement).toBe(screen.getByRole("heading", { name: "Read these out loud" }));
    cleanup();
    await open();
    expect(screen.queryByRole("region", { name: "Study days" })).toBeNull();
    expect(screen.getByText(round[2].strong)).toBeTruthy();
  });
  it("has no moment for a round from an earlier day", async () => {
    start({ activeDays: [BEFORE, TODAY], rounds: { rag: { step: 6, picks: [0, 0, 0], days: [{ day: BEFORE, got: 1 }] } } });
    await open();
    expect(screen.queryByRole("region", { name: "Study days" })).toBeNull();
  });
  it("closes with Escape, but an open dialog takes the key first", async () => {
    const user = userEvent.setup();
    history.replaceState(null, "", "/follow/rag");
    await open();
    const dialog = document.body.appendChild(document.createElement("div"));
    dialog.setAttribute("role", "dialog");
    await user.keyboard("{Escape}");
    expect(location.pathname).toBe("/follow/rag");
    dialog.remove();
    await user.keyboard("{Escape}");
    expect(location.pathname).toBe("/interview");
  });

  it("offers only the questions that it did not ask", async () => {
    start({ lessons: { embed: { step: "", done: BEFORE } }, due: {}, rounds: { embed: { step: 6, picks: embedRound.map((f) => f.ok), days: [{ day: BEFORE, got: 3 }] } } });
    await open("embed");
    const [asked, other] = questionOf("embed").more;
    expect(screen.queryByText(asked!.q)).toBeNull();
    expect(screen.getByText(other!.q)).toBeTruthy();
  });
});

describe("the way in", () => {
  it("leads to the lesson and says why, before the lesson is finished", async () => {
    start({ lessons: {}, due: {} });
    await open();
    expect(screen.getByText(/The round opens when you finish the lesson/)).toBeTruthy();
    expect(screen.getByRole("link", { name: "Start the lesson" }).getAttribute("href")).toBe("/lesson/rag");
    expect(document.body.textContent).not.toContain(round[0].ask);
  });
  it("says when there is no such round", async () => {
    await open("nothing");
    expect(screen.getByRole("heading", { name: "Round not found" })).toBeTruthy();
  });

  it("is the main button after the lesson, and the next lesson is the second one", () => {
    render(<Done lesson={rag} right={3} of={3} text="" />);
    const links = within(screen.getByRole("main")).getAllByRole("link");
    expect(links[0]!.getAttribute("href")).toBe("/follow/rag");
    expect(links[1]!.getAttribute("href")).toBe("/lesson/model");
    for (const m of questionOf("rag").more) expect(screen.queryByText(m.q)).toBeNull();
  });
  it("gives the place to the next lesson when the round is done", () => {
    start({ rounds: { rag: { step: 6, picks: [1, 2, 0], days: [{ day: TODAY, got: 3 }] } } });
    render(<Done lesson={rag} right={3} of={3} text="" />);
    expect(within(screen.getByRole("main")).getAllByRole("link")[0]!.getAttribute("href")).toBe("/lesson/model");
    expect(screen.getByRole("link", { name: "Read them again" }).getAttribute("href")).toBe("/follow/rag");
  });

  it("ends with the next interview question, and a way to all of them", async () => {
    start({ rounds: { rag: { step: 6, picks: [0, 0, 0], days: [{ day: BEFORE, got: 1 }] } } });
    await open();
    expect(screen.getByRole("link", { name: /^Next question/ }).getAttribute("href")).toBe("/interview/embed");
    expect(screen.getByRole("link", { name: "All interview questions" }).getAttribute("href")).toBe("/interview");
    expect(screen.getByRole("link", { name: "Close the round" }).getAttribute("href")).toBe("/interview");
  });

  it("is on the finished lesson and on the question for a reader from before the rounds", () => {
    // Saved by a version that knew no rounds.
    const old = { v: 1, started: BEFORE, planDays: [1, 4], activeDays: [BEFORE], lessons: { rag: { step: 0, done: BEFORE } }, marks: {}, due: { rag: { day: addDays(TODAY, 1), gap: 0 } }, drills: {}, projects: {}, drafts: {} };
    const p = store.clean(old)!;
    expect(p).toEqual({ ...old, lessons: { rag: { step: "", done: BEFORE } }, plans: [], drillDays: {}, rounds: {} });
    store.replaceAll(p);
    render(<LessonView id="rag" />);
    expect(screen.getByRole("link", { name: "Answer three follow-up questions" }).getAttribute("href")).toBe("/follow/rag");
    cleanup();
    act(() => store.saveDraft("i-rag", { day: TODAY, stage: "compare", text: "", set: 0, picks: [], at: 0 }));
    render(<QuestionView id="rag" />);
    expect(screen.getByRole("button", { name: "Answer three follow-up questions" })).toBeTruthy();
  });

  it("stays closed on the day when the question is back, also in the middle of a round", async () => {
    start({ due: { rag: { day: TODAY, gap: 0 } }, rounds: { rag: { step: 3, picks: [1], days: [] } } });
    await open();
    expect(screen.getByRole("link", { name: "Answer it now" }).getAttribute("href")).toBe("/check");
    for (const f of round) for (const text of [f.ask, f.strong, ...f.options.map((o) => o.text)]) expect(document.body.textContent).not.toContain(text);
    store.saveDraft("i-rag", { day: TODAY, stage: "compare", text: "", set: 0, picks: [], at: 0 });
    for (const page of [<LessonView id="rag" />, <Practice />, <Interview />, <QuestionView id="rag" />, <Done lesson={rag} right={3} of={3} text="" />]) {
      cleanup();
      render(page);
      expect(document.querySelector('a[href="/follow/rag"]')).toBeNull();
      for (const m of questionOf("rag").more) expect(document.body.textContent).not.toContain(m.a);
    }
    // The answer opens the round again, at the same place.
    act(() => store.finishCheck("rag", 3, 3, ""));
    cleanup();
    await open();
    expect(ask()).toBe(round[1].ask);
  });
  it("closes when the day changes while the round is on screen", async () => {
    await open();
    act(() => store.replaceAll({ ...store.get(), due: { rag: { day: TODAY, gap: 0 } } }));
    expect(screen.queryByText(round[0].ask)).toBeNull();
  });
});

describe("saved rounds", () => {
  const read = (rounds: unknown) => store.clean({ v: 1, rounds })!.rounds;
  it("drop what does not fit", () => {
    expect(read({ rag: "x", embed: null, "BAD KEY": { step: 1 } })).toEqual({});
    expect(read([1])).toEqual({});
    expect(read({ rag: { step: 99, picks: [7, "a", 1], last: { day: "soon", got: 2 } } })).toEqual({ rag: { step: 0, picks: [1], days: [] } });
    expect(read({ rag: { step: 2, picks: [1], days: [{ day: TODAY, got: 9 }] } }).rag!.days).toEqual([]);
    expect(read({ rag: { step: 0, picks: [], days: "x" } }).rag!.days).toEqual([]);
  });
  it("keep one result for each day, in order", () => {
    const days = [{ day: TODAY, got: 1 }, null, { day: BEFORE, got: 2, more: "x" }, { day: TODAY, got: 3 }, { day: "soon", got: 1 }];
    expect(read({ rag: { step: 0, picks: [], days } }).rag!.days).toEqual([{ day: BEFORE, got: 2 }, { day: TODAY, got: 3 }]);
    start({ rounds: { rag: { step: 4, picks: [0, 0], days: [{ day: BEFORE, got: 1 }] } } });
    store.finishRound("rag", [0, 0, 0], 2);
    store.finishRound("rag", [1, 1, 1], 0);
    expect(store.get().rounds.rag!.days).toEqual([{ day: BEFORE, got: 1 }, { day: TODAY, got: 0 }]);
    expect(store.clean(JSON.parse(localStorage.getItem("plainly.v1")!))).toEqual(store.get());
    expect(doneOn(store.get(), BEFORE).at(-1)).toEqual({ kind: "round", title: rag.title, note: "Follow-up round, 1 of 3 strong replies" });
    expect(doneOn(store.get(), TODAY).map((e) => e.note)).toEqual(["Follow-up round, 0 of 3 strong replies"]);
  });
  it("never stand behind a question without a reply", () => {
    expect(read({ rag: { step: 6, picks: [] } }).rag!.step).toBe(1);
    expect(read({ rag: { step: 6, picks: [0, 0] } }).rag!.step).toBe(5);
    expect(read({ rag: { step: 6, picks: [0, 0, 0] } }).rag!.step).toBe(6);
  });
  it("say what the reader can do", () => {
    const p = store.get();
    expect(roundState({ ...p, lessons: {} }, rag)).toBe("locked");
    expect(roundState(p, rag)).toBe("new");
    expect(roundState({ ...p, rounds: { rag: { step: 1, picks: [], days: [] } } }, rag)).toBe("half");
    expect(roundState({ ...p, rounds: { rag: { step: 6, picks: [0, 0, 0], days: [{ day: TODAY, got: 0 }] } } }, rag)).toBe("done");
  });
});

it("each lesson has a round, and the part of the answer that it digs into", async () => {
  const ready = CHAPTERS.filter((c) => c.ready).map((c) => c.id);
  expect(Object.keys(ROUNDS)).toEqual(LESSONS.filter((l) => ready.includes(l.chapter)).map((l) => l.id));
  for (const [id, r] of Object.entries(ROUNDS)) {
    const q = questionOf(lessonOf(id)!.question), content = (await r.load()).round;
    expect(q.parts[r.from], id).toBeDefined();
    for (const i of r.more) expect(q.more[i], id).toBeDefined();
    expect(momentOf(content, { step: 0, picks: [] }).at).toBe(0);
  }
});
