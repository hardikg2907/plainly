// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CHECKS } from "@/content/checks";
import { SideMenu } from "@/frame/side-menu";
import * as store from "@/lib/store";
import type { Progress } from "@/lib/store";
import { nextPlanned, planned, runs } from "@/lib/streak";
import { readBackup } from "@/progress/backup";
import Course from "@/views/home";
import LessonView from "@/views/lesson";
import ProgressPage from "@/views/progress";
import { doneOn } from "./done-on";
import { ignite } from "./fire";
import { lookOf } from "./looks";
import { Moment } from "./moment";
import { forgetShown } from "./shown";
import { loadAll } from "@/lesson/load-all";

// These tests leave a result faster than a person can read it. seen.test.tsx covers the wait.
vi.mock("@/lesson/seen", async (real) => ({ ...(await real<typeof import("@/lesson/seen")>()), seen: () => true }));

beforeAll(loadAll);
const TODAY = "2026-12-24"; // A Thursday.
const at = (over: Partial<Progress>): Progress => ({ ...store.empty(), started: "2026-12-01", ...over });
const run = (over: Partial<Progress>, day = TODAY) => runs(at(over), day);
const mark = (day: string, got: number, kind: store.MarkKind, cases = true) => ({ day, got, of: 3, kind, text: "", ...(cases ? { cases: true as const } : {}) });
const go = (day: number, hour = 21) => vi.setSystemTime(new Date(2026, 11, day, hour));

let less = false;
beforeEach(() => {
  less = false;
  vi.useFakeTimers({ toFake: ["Date"] });
  go(24);
  vi.stubGlobal("scrollTo", () => {});
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: less && q.includes("reduced-motion"), addEventListener: () => {}, removeEventListener: () => {} }));
  // jsdom has no canvas, so each test here is a browser without one.
  HTMLCanvasElement.prototype.getContext = () => null;
  history.replaceState(null, "", "/");
  localStorage.clear();
  forgetShown();
  store.replaceAll(store.empty());
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });

describe("days in a row", () => {
  it("counts study days, and only a missed planned day ends the run", () => {
    const planDays = [1, 4];
    expect(run({ planDays, activeDays: ["2026-12-17", "2026-12-21", TODAY] }).now).toBe(3);
    expect(run({ planDays, activeDays: ["2026-12-17", TODAY] }).now).toBe(1);
    // Today is planned and not over yet.
    expect(run({ planDays, activeDays: ["2026-12-17", "2026-12-21"] }).now).toBe(2);
    expect(run({ planDays, activeDays: ["2026-12-17", "2026-12-21"] }, "2026-12-25").now).toBe(0);
    expect(runs(store.empty(), TODAY)).toEqual({ now: 0, best: 0 });
  });
  it("keeps the longest run after it ended", () => {
    expect(run({ planDays: [1, 4], activeDays: ["2026-12-03", "2026-12-07", "2026-12-10", "2026-12-21", TODAY] })).toEqual({ now: 2, best: 3 });
  });
  it("a new plan changes nothing before the day when it was made", () => {
    store.replaceAll(at({ planDays: [1, 4], activeDays: ["2026-12-14", "2026-12-17", "2026-12-21"] }));
    store.setPlanDays([0, 1, 2, 3, 4, 5, 6]);
    const p = store.get();
    expect(p.plans).toEqual([{ until: TODAY, days: [1, 4] }]);
    expect(runs(p, TODAY).now).toBe(3);
    expect([planned(p, "2026-12-22"), planned(p, "2026-12-29")]).toEqual([false, true]);
    // From today the new plan holds, so Friday ends the run.
    expect(runs({ ...p, activeDays: [...p.activeDays, TODAY] }, "2026-12-26").now).toBe(0);
  });
  it("saves the plan once a day, and never before the first study day", () => {
    store.setPlanDays([2]);
    expect(store.get().plans).toEqual([]);
    store.replaceAll(at({ planDays: [1] }));
    store.setPlanDays([1, 2]);
    store.setPlanDays([3]);
    expect(store.get()).toMatchObject({ planDays: [3], plans: [{ until: TODAY, days: [1] }] });
  });
  it("finds the next planned day", () => {
    expect(nextPlanned(at({ planDays: [4] }), TODAY)).toBe("2026-12-31");
    expect(nextPlanned(at({ planDays: [] }), TODAY)).toBeUndefined();
  });
});

describe("saved data", () => {
  // Written before the calendar: no history of plans, and one day for each drill.
  const OLD = { v: 1, started: "2026-12-10", planDays: [1, 4, 6], activeDays: ["2026-12-10", "2026-12-12", "2026-12-14", "2026-12-17", "2026-12-19", "2026-12-21"], lessons: { model: { step: 0, done: "2026-12-10" } }, marks: {}, due: {}, drills: { "two-models": "2026-12-19" }, projects: {}, drafts: {} };
  it("reads old progress with the same run as before", () => {
    const p = store.clean(OLD)!;
    expect(p).toEqual({ ...OLD, lessons: { model: { step: "", done: "2026-12-10" } }, plans: [], drillDays: {}, rounds: {}, builds: {}, gaps: {} });
    expect(runs(p, TODAY)).toEqual({ now: 6, best: 6 });
    expect(doneOn(p, "2026-12-19")).toEqual([{ kind: "drill", title: "Search broke overnight", note: "Drill done" }]);
  });
  it("keeps every day of a drill, with the old one", () => {
    store.replaceAll(store.clean(OLD)!);
    store.finishDrill("two-models");
    store.finishDrill("two-models");
    expect(store.get()).toMatchObject({ drills: { "two-models": TODAY }, drillDays: { "two-models": ["2026-12-19", TODAY] } });
    expect(doneOn(store.get(), "2026-12-19")).toHaveLength(1);
  });
  it("carries the new data through an export and an import", async () => {
    const p = at({ plans: [{ until: "2026-12-15", days: [2] }], drillDays: { "two-models": ["2026-12-19", TODAY] } });
    expect(await readBackup(new File([JSON.stringify(p)], "p.json"))).toEqual({ ok: true, data: p });
  });
  it("drops bad plans and bad days", () => {
    const p = store.clean({ v: 1, plans: [{ until: "2026-12-20", days: [3, 9, "1", 3] }, { until: "soon", days: [1] }, 4, { until: "2026-12-02" }], drillDays: { "two-models": [TODAY, "x", TODAY, "2026-12-01"], "BAD KEY": [TODAY] } })!;
    expect(p.plans).toEqual([{ until: "2026-12-02", days: [] }, { until: "2026-12-20", days: [3] }]);
    expect(p.drillDays).toEqual({ "two-models": ["2026-12-01", TODAY] });
  });
});

describe("the moment", () => {
  const ready = (day = TODAY) => { const p = store.get(); store.replaceAll({ ...p, lessons: { ...p.lessons, rag: { step: "end", done: null } }, drafts: { "l-rag": { day, stage: "cases", text: "", set: 0, picks: [0, 0], at: 2 } } }); };
  const finish = async (user: ReturnType<typeof userEvent.setup>) => {
    render(<LessonView id="rag" />);
    await user.click(screen.getAllByRole("button", { name: new RegExp(CHECKS.rag![2]!.options[0]!.text.slice(0, 20).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")) })[0]!);
    await user.click(screen.getByRole("button", { name: /See your result/ }));
    expect(screen.getByText("Lesson finished")).toBeTruthy();
  };
  const moment = () => screen.queryByRole("region", { name: "Study days" });

  it("plays once a day, also in a second tab, and again on the next day", async () => {
    const user = userEvent.setup();
    ready();
    await finish(user);
    expect(moment()!.textContent).toContain("1study dayYour first one. The next planned day is Saturday.");
    cleanup();
    // A reload and a second tab know it only from the storage.
    expect(localStorage.getItem("plainly.moment")).toBe(TODAY);
    ready();
    await finish(user);
    expect(moment()).toBeNull();
    cleanup();
    go(25, 0);
    ready("2026-12-25");
    await finish(user);
    expect(moment()!.textContent).toContain("2study days in a rowThe next planned day is tomorrow.");
  });
  it("does not play for a finished lesson that is opened again", () => {
    store.replaceAll(at({ activeDays: [TODAY], lessons: { rag: { step: "", done: TODAY } } }));
    render(<LessonView id="rag" />);
    expect(screen.getByText(/You finished this lesson/)).toBeTruthy();
    expect(moment()).toBeNull();
  });
  it("says nothing about a break", () => {
    store.replaceAll(at({ activeDays: ["2026-12-03", TODAY] }));
    render(<Moment load={() => new Promise(() => {})} />);
    expect(moment()!.textContent).toContain("1study dayToday counts. The next planned day is Saturday.");
  });
  it("shows the still picture when the fire cannot load, or has no canvas", async () => {
    store.replaceAll(at({ activeDays: [TODAY] }));
    const { unmount } = render(<Moment load={() => Promise.reject(new Error("offline"))} />);
    await waitFor(() => expect(moment()!.dataset.state).toBe("still"));
    unmount();
    render(<Moment load={() => import("./fire")} />);
    await waitFor(() => expect(moment()!.dataset.state).toBe("still"));
    expect(moment()!.querySelector("canvas")).toBeNull();
  });
  it("falls back to the still picture when the fire stops with an error, and ends it when the reader leaves", async () => {
    store.replaceAll(at({ activeDays: [TODAY] }));
    const end = vi.fn();
    let fail = () => {};
    const fire = { ignite: (_: HTMLElement, o: { onFail: () => void }) => { fail = o.onFail; return end; }, warm: () => {}, cool: () => {} };
    const { unmount } = render(<Moment load={() => Promise.resolve(fire)} />);
    await waitFor(() => expect(moment()!.dataset.state).toBe("fire"));
    act(() => fail());
    expect(moment()!.dataset.state).toBe("still");
    unmount();
    expect(end).toHaveBeenCalled();
  });
  it("asks for one picture without movement when the reader wants less movement", async () => {
    less = true;
    store.replaceAll(at({ activeDays: [TODAY] }));
    const ignited = vi.fn((_stage: HTMLElement, _options: Parameters<typeof ignite>[1]) => () => {});
    render(<Moment load={() => Promise.resolve({ ignite: ignited, warm: () => {}, cool: () => {} })} />);
    await waitFor(() => expect(ignited).toHaveBeenCalled());
    expect(ignited.mock.calls[0]![1]).toMatchObject({ still: true, n: 1 });
  });
  it("has a larger fire on day 5, 10, 25 and 50", () => {
    const embers = [1, 3, 5, 10, 25, 50].map((n) => lookOf(n).embers);
    expect(embers).toEqual([...embers].sort((a, b) => a - b));
    expect(new Set(embers).size).toBe(6);
    expect([lookOf(4), lookOf(7), lookOf(100), lookOf(75)]).toEqual([lookOf(3), lookOf(3), lookOf(50), lookOf(25)]);
  });
});

describe("the calendar", () => {
  const p = at({
    planDays: [1, 4, 6], activeDays: ["2026-12-01", "2026-12-17", "2026-12-22", TODAY], lessons: { model: { step: "", done: "2026-12-17" } },
    marks: { model: [mark("2026-12-17", 2, "lesson"), mark(TODAY, 3, "cold")], rag: [mark("2026-12-17", 3, "cold", false)] }, drills: { "two-models": TODAY }, drillDays: { "two-models": ["2026-12-17", TODAY] },
  });
  it("lists what was done on a day", () => {
    expect(doneOn(p, "2026-12-17").map((x) => x.note)).toEqual(["Lesson finished, 2 of 3 cases right", "The question came back", "Drill done"]);
    expect(doneOn(p, TODAY).map((x) => x.note)).toEqual(["The question came back, 3 of 3 cases right", "Drill done"]);
    expect(doneOn(p, "2026-12-22").map((x) => x.kind)).toEqual(["other"]);
    expect(doneOn(p, "2026-12-23")).toEqual([]);
  });
  it("opens on today, and moves with a click, the arrow keys and the month buttons", async () => {
    const user = userEvent.setup();
    store.replaceAll({ ...p, started: "2026-11-10", activeDays: ["2026-11-10", ...p.activeDays] });
    render(<ProgressPage />);
    const box = within(screen.getByRole("region", { name: "Study days" }));
    const title = () => box.getByRole("heading", { level: 3 }).textContent;
    expect(title()).toBe("Thursday 24 December");
    await user.click(box.getByRole("button", { name: /17 December, studied/ }));
    expect(box.getByText("Lesson finished, 2 of 3 cases right")).toBeTruthy();
    await user.keyboard("{ArrowUp}{ArrowRight}");
    expect(title()).toBe("Friday 11 December");
    expect(document.activeElement!.getAttribute("aria-label")).toBe("Friday 11 December");
    expect(box.getByText("Nothing on this day.")).toBeTruthy();
    await user.click(box.getByRole("button", { name: "Earlier month" }));
    expect(title()).toBe("Tuesday 10 November");
    expect(box.getByRole("button", { name: "Earlier month" })).toHaveProperty("disabled", true);
    await user.click(box.getByRole("button", { name: "Later month" }));
    expect(title()).toBe("Thursday 24 December");
    await user.click(box.getByRole("button", { name: /26 December, planned/ }));
    expect(box.getByText("A planned study day.")).toBeTruthy();
  });
  it("opens from the flame in the menu and from the card on the course page", () => {
    store.replaceAll(p);
    render(<><SideMenu path="/" /><Course id="" /></>);
    expect(screen.getByRole("link", { name: /of study in a row, with today/ }).getAttribute("href")).toBe("/progress");
    expect(screen.getByRole("link", { name: /study days? in a row$|^1 study day$/ }).getAttribute("href")).toBe("/progress");
  });
});
