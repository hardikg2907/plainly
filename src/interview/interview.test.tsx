// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { DRILLS } from "@/content/drills";
import { isListed, LESSONS as WRITTEN } from "@/content/lessons";
import { questionOf } from "@/content/questions";
import { drillsOf } from "@/drills/logic";
import { SideMenu } from "@/frame/side-menu";
import { SidebarMenu } from "@/components/ui/sidebar";
import { addDays, dayKey } from "@/lib/dates";
import * as store from "@/lib/store";
import { loadAll } from "@/lesson/load-all";
import { nextStep } from "@/progress/logic";
import Interview from "@/views/interview";
import Question from "@/views/question";
import { draftKey, triedOf } from "./logic";

// The reader's lists have the lessons of ready chapters only.
const LESSONS = WRITTEN.filter(isListed);

// These tests press on faster than a person can read. One of them turns the wait back on.
const reader = vi.hoisted(() => ({ hasRead: true }));
vi.mock("@/lesson/seen", async (real) => ({ ...(await real<typeof import("@/lesson/seen")>()), seen: () => reader.hasRead }));

window.scrollTo = () => {};

const TODAY = dayKey(), BEFORE = addDays(TODAY, -3);
const done = { step: "", done: BEFORE };
const draft = (more: Partial<store.Draft> = {}): store.Draft => ({ day: BEFORE, stage: "write", text: "", set: 0, picks: [], at: 0, ...more });
const start = (more: Partial<store.Progress> = {}) => store.replaceAll({ ...store.empty(), ...more });
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const box = () => screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Your answer" });
const rag = questionOf("rag");
/** What a new tab reads, and then the page again. */
const reload = (id = "rag") => {
  store.replaceAll(store.clean(JSON.parse(localStorage.getItem("plainly.v1")!))!);
  cleanup();
  render(<Question id={id} />);
};

beforeEach(() => { localStorage.clear(); start(); reader.hasRead = true; history.replaceState(null, "", "/interview/rag"); });
beforeAll(loadAll);
afterEach(cleanup);

describe("the interview page", () => {
  // One list for each chapter that has lessons.
  const rows = () => screen.getAllByRole("list", { name: /^Interview questions/ }).flatMap((list) => within(list).getAllByRole("link"));

  it("lists one question for each lesson, and only the drills for talking, choosing and design", () => {
    render(<Interview />);
    expect(rows().map((a) => a.getAttribute("href"))).toEqual(LESSONS.map((l) => `/interview/${l.question}`));
    expect(screen.getAllByText("Not tried")).toHaveLength(LESSONS.length);
    const drills = screen.getAllByRole("list", { name: /^Talk, choose and design/ }).flatMap((list) => within(list).getAllByRole("link"));
    expect(drills.map((a) => a.getAttribute("href")).sort()).toEqual(drillsOf("interview").map((d) => `/drills/${d.id}`).sort());
    expect(drills.length).toBe(DRILLS.filter((d) => ["talk", "choose", "design"].includes(d.kind) && LESSONS.some((l) => l.id === d.lesson)).length);
    expect(screen.getByRole("link", { name: "Start the lesson" }).getAttribute("href")).toBe(`/lesson/${LESSONS[0]!.id}`);
  });

  it("says for each question whether it is not tried, tried, or done with its follow-up", () => {
    start({
      drafts: { "i-model": draft({ text: "One word at a time." }), "i-rag": draft({ stage: "compare" }), "i-embed": draft() },
      rounds: { chunk: { step: 6, picks: [0, 0, 0], days: [{ day: BEFORE, got: 3 }] }, hybrid: { step: 1, picks: [0], days: [] } },
    });
    render(<Interview />);
    const notes = rows().map((a) => /Not tried|Tried|Follow-up done/.exec(a.textContent!)![0]);
    const marked: Record<string, string> = { model: "Tried", rag: "Tried", chunk: "Follow-up done", hybrid: "Tried" };
    expect(notes).toEqual(LESSONS.map((l) => marked[l.id] ?? "Not tried"));
    expect(screen.getByText("4").parentElement!.textContent).toBe(`4 of ${LESSONS.length} questions tried`);
  });

  it("offers a new question of a finished lesson, and after that its follow-up round", () => {
    start({ lessons: { rag: done } });
    render(<Interview />);
    expect(screen.getByRole("link", { name: "Answer this question" }).getAttribute("href")).toBe("/interview/rag");
    cleanup();
    start({ lessons: { rag: done }, drafts: { "i-rag": draft({ stage: "compare" }) } });
    render(<Interview />);
    expect(screen.getByRole("link", { name: "Start the follow-up round" }).getAttribute("href")).toBe("/follow/rag");
    cleanup();
    start({ lessons: { rag: done }, due: { rag: { day: TODAY, gap: 0 } } });
    render(<Interview />);
    expect(screen.queryByRole("link", { name: "Answer this question" })).toBeNull();
  });

  it("leaves the interview drills out of the course's next step", () => {
    const all = store.empty();
    all.activeDays = [BEFORE];
    for (const l of LESSONS) all.lessons[l.id] = done;
    for (const d of drillsOf("practice")) all.drills[d.id] = BEFORE;
    expect(nextStep(all).kind).toBe("project");
  });

  it("is the marked place in the menu, also for its drills", () => {
    for (const [path, name] of [["/interview", "Interview"], ["/drills/explain-rag", "Interview"], ["/drills/two-models", "Practice"]]) {
      render(<SidebarMenu><SideMenu path={path!} /></SidebarMenu>);
      const here = within(screen.getByRole("navigation", { name: "Main" })).getAllByRole("link").filter((a) => a.getAttribute("aria-current") === "page");
      expect(here.map((a) => a.textContent), path).toEqual([expect.stringMatching(new RegExp(`^${name}`))]);
      cleanup();
    }
  });
});

describe("a question", () => {
  it("is open without a finished lesson, and says which lesson explains it", () => {
    render(<Question id="rag" />);
    expect(document.title).toBe("Interview: RAG basics · Plainly");
    expect(screen.getByRole("heading", { name: rag.text })).toBeTruthy();
    expect(screen.getByRole("link", { name: "RAG basics" }).getAttribute("href")).toBe("/lesson/rag");
    expect(within(screen.getByRole("list", { name: "The parts of a strong answer" })).getAllByRole("listitem")).toHaveLength(rag.parts.length);
    expect(document.body.textContent).not.toContain(rag.parts[0]!.text);
    // Opening it is no try.
    expect(store.get().drafts).toEqual({});
  });

  it("keeps the ticked points after a reload", async () => {
    render(<Question id="rag" />);
    await userEvent.setup().click(screen.getAllByRole("checkbox")[1]!);
    store.replaceAll(store.clean(JSON.parse(JSON.stringify(store.get())))!);
    cleanup();
    render(<Question id="rag" />);
    expect(screen.getAllByRole("checkbox").map((c) => c.getAttribute("aria-checked"))).toEqual(rag.parts.map((_, i) => String(i === 1)));
  });

  it("does not name the lesson when it is finished", () => {
    start({ lessons: { rag: done } });
    render(<Question id="rag" />);
    expect(screen.queryByRole("link", { name: "RAG basics" })).toBeNull();
  });

  it("saves the words, keeps them after a reload in each part, and shows them next to the strong answer", async () => {
    const user = userEvent.setup();
    render(<Question id="rag" />);
    await user.type(box(), "It guesses.{Enter}So we search first.");
    const words = "It guesses.\nSo we search first.";
    expect(store.get().drafts[draftKey("rag")]).toMatchObject({ stage: "write", text: words });
    reload();
    expect(box().value).toBe(words);

    box().focus();
    await user.keyboard("{Control>}{Enter}{/Control}");
    expect(store.get().drafts["i-rag"]!.stage).toBe("compare");
    expect(document.activeElement?.id).toBe("ask");
    reload();
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.getByRole("heading", { name: "Your words" }).nextSibling!.textContent).toBe(words);
    for (const part of rag.parts) expect(screen.getByText(part.name)).toBeTruthy();
    expect(screen.getByRole("link", { name: /Open in Claude/ }).getAttribute("href")).toContain(encodeURIComponent("So we search first."));
    expect(screen.getByRole("link", { name: /Open in ChatGPT/ }).getAttribute("rel")).toBe("noopener noreferrer");

    await user.click(button("Back"));
    expect(box().value).toBe(words);
    expect(document.activeElement?.id).toBe("ask");
    reload();
    expect(box().value).toBe(words);
    expect(triedOf(store.get(), LESSONS[1]!)).toBe("tried");
  });

  it("cuts saved words that are too long", () => {
    const p = store.clean({ v: 1, drafts: { "i-rag": { ...draft(), text: "x".repeat(9000) } } })!;
    expect(p.drafts["i-rag"]!.text).toHaveLength(4000);
  });

  it("compares with Enter, goes back with Backspace, and counts an answer that was only said", async () => {
    const user = userEvent.setup();
    render(<Question id="rag" />);
    await user.keyboard("{Enter}");
    expect(screen.getByText("You wrote nothing this time.")).toBeTruthy();
    await user.keyboard("{Backspace}");
    expect(box().value).toBe("");
    expect(triedOf(store.get(), LESSONS[1]!)).toBe("tried");
    await user.keyboard("{Enter}");
    await user.keyboard("{ArrowLeft}");
    expect(box()).toBeTruthy();
  });

  it("never sends and goes on with one press", async () => {
    render(<Question id="rag" />);
    reader.hasRead = false;
    fireEvent.keyDown(window, { key: "Enter" });
    fireEvent.keyDown(window, { key: "Enter", repeat: true });
    expect(store.get().drafts["i-rag"]!.stage).toBe("compare");
    // A quick second press or a double click is not a new wish.
    fireEvent.keyDown(window, { key: "Enter" });
    fireEvent.click(button("Next question"));
    expect(location.pathname).toBe("/interview/rag");
    reader.hasRead = true;
    fireEvent.keyDown(window, { key: "Enter" });
    expect(location.pathname).toBe("/interview/embed");
  });

  it("leads to the follow-up round of a finished lesson, or past it", async () => {
    const user = userEvent.setup();
    start({ lessons: { rag: done }, drafts: { "i-rag": draft({ stage: "compare" }) } });
    render(<Question id="rag" />);
    await user.click(button("Skip to the next question"));
    expect(location.pathname).toBe("/interview/embed");
    await user.click(button("Answer three follow-up questions"));
    expect(location.pathname).toBe("/follow/rag");
    act(() => store.saveRound("rag", { step: 6, picks: [0, 0, 0], days: [{ day: BEFORE, got: 2 }] }));
    cleanup();
    render(<Question id="rag" />);
    expect(screen.getByRole("link", { name: "Read them again" }).getAttribute("href")).toBe("/follow/rag");
    await user.click(button("Next question"));
    expect(location.pathname).toBe("/interview/embed");
  });

  it("ends the list after the last question", () => {
    const last = LESSONS.at(-1)!.question;
    start({ drafts: { [`i-${last}`]: draft({ stage: "compare" }) } });
    render(<Question id={last} />);
    expect(button("All interview questions")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Skip/ })).toBeNull();
  });

  it("hides the strong answer on the day when the question is back", async () => {
    const user = userEvent.setup();
    start({ lessons: { rag: done }, due: { rag: { day: TODAY, gap: 0 } } });
    render(<Question id="rag" />);
    await user.type(box(), "My words.");
    await user.click(button("Compare with a strong answer"));
    expect(screen.getByText("My words.")).toBeTruthy();
    for (const part of rag.parts) expect(document.body.textContent).not.toContain(part.text.slice(0, 40));
    expect(screen.queryByRole("link", { name: /Open in/ })).toBeNull();
    await user.click(button("Answer it now"));
    expect(location.pathname).toBe("/check");
  });

  it("closes with Escape", async () => {
    const user = userEvent.setup();
    render(<Question id="rag" />);
    await user.keyboard("{Escape}");
    expect(location.pathname).toBe("/interview");
  });

  it("says when there is no such question", () => {
    render(<Question id="nothing" />);
    expect(screen.getByRole("heading", { name: "Question not found" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "All interview questions" }).getAttribute("href")).toBe("/interview");
  });
});
