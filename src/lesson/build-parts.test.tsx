// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";
import * as store from "@/lib/store";
import type { Ask, Reply, RunResult, Test } from "@/worker/types";
import { deepParts, inParts } from "./deep.fixture";
import { loadAll } from "./load-all";
import { Player } from "./player";
import { MOMENT } from "./seen";

class FakeWorker {
  static all: FakeWorker[] = [];
  onmessage: ((e: { data: Reply }) => void) | null = null;
  onerror: (() => void) | null = null;
  asked: Ask[] = [];
  constructor() { FakeWorker.all.push(this); }
  postMessage(a: Ask) { this.asked.push(a); }
  terminate() {}
}
const worker = () => FakeWorker.all.at(-1)!;
const say = (data: Reply) => act(async () => { worker().onmessage?.({ data }); });
const runs = () => worker().asked.filter((a) => a.t === "run");
/** Answers the last run. The text of `got` is what a failing test gave. */
const reply = (good: boolean, more: Partial<RunResult> & { got?: string } = {}) => {
  const run = runs().at(-1)!, { got = "None", ...rest } = more;
  const tests = (JSON.parse(run.tests) as Test[]).map((t) => ({ call: t.call, want: t.want, got: good ? t.want : got, ok: good, error: null, printed: "" }));
  return say({ t: "done", id: run.id, result: { error: null, printed: "", tests, ...rest } });
};

let late = 0;
const real = performance.now.bind(performance);
const read = () => { late += MOMENT; };
globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} };
Element.prototype.scrollIntoView ??= () => {};
window.scrollTo = () => {};
beforeAll(loadAll);
beforeEach(() => {
  localStorage.clear();
  store.replaceAll(store.empty());
  FakeWorker.all = [];
  vi.stubGlobal("Worker", FakeWorker);
  vi.spyOn(performance, "now").mockImplementation(() => real() / 100 + late);
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

const [one, two] = inParts.parts!;
const open = async () => {
  store.saveStep("embed", "build");
  render(<Player lesson={deepParts} />);
  await say({ t: "ready" });
  read();
  return userEvent.setup();
};
const button = (name: string) => screen.getByRole<HTMLButtonElement>("button", { name });
const gap = (n = 0) => document.getElementById(`field-${n}`) as HTMLTextAreaElement;
const title = () => document.getElementById("ask")!.textContent;
const saved = () => store.get().gaps.embed!.build!;
const said = () => document.getElementById("said")!.textContent!;

it("a build goes part by part: a wrong answer, “Show me”, a right answer, and then the finished code", async () => {
  const user = await open();
  expect(title()).toBe(one!.title);
  await user.keyboard("question{Tab}name{Enter}");
  expect(runs().at(-1)).toMatchObject({ code: "def of(question, name):\n    number = points[name]\n    return score(question, name)\n", tests: JSON.stringify(one!.tests) });
  await reply(false, { got: "-3" });
  expect(said()).toContain("of(4, 'Lost deliveries') gives -3. It should give -1.");
  expect(gap(1).value).toBe("name");
  await user.click(button("Show me"));
  expect([gap(0).value, gap(1).value]).toEqual(one!.fill);
  read();
  await user.keyboard("{Enter}");
  expect(title()).toBe(two!.title);
  read();
  await user.keyboard("of(question, name){Enter}");
  await reply(true);
  expect(said()).toContain("Yes, that is right.");
  // The press that sent the answer never goes on.
  await user.keyboard("{Enter}");
  expect(title()).toBe(two!.title);
  expect(store.get().builds).toEqual({ embed: { build: "shown" } });
  read();
  await user.keyboard("{Enter}");
  expect(title()).toBe(inParts.title);
  read();
  await user.click(button("Run it"));
  expect(runs().at(-1)!.code).toContain(`return score(question, number)\n\ndef best(question):`);
  await reply(true, { printed: "Spare parts\n" });
  expect(screen.getByText("Spare parts")).toBeTruthy();
  expect(screen.getByText(inParts.then[0]!)).toBeTruthy();
});

it("changes to the finished code stay after a reload, until an answer in a gap changes", async () => {
  const done = { at: 2, typed: inParts.parts!.map((p) => p.fill), right: inParts.parts!.map((p) => p.fill), shown: [] };
  const code = () => document.querySelector("textarea")!.value;
  store.saveGaps("embed", "build", done);
  const user = await open(), first = code();
  await user.type(document.querySelector("textarea")!, "print(1)");
  await user.click(button("Run it"));
  await reply(true, { error: { text: "NameError: name 'x' is not defined", line: 1 } });
  expect(screen.getByText(/does not know the name/)).toBeTruthy();
  expect(screen.queryByText(inParts.then[0]!)).toBeNull();
  cleanup();
  await open();
  expect(code()).toBe(`${first}print(1)`);
  cleanup();
  store.saveGaps("embed", "build", { ...done, right: [["number", "question"], done.right[1]!] });
  await open();
  expect(code()).toContain("number");
  expect(code()).not.toContain("print(1)");
});

it("saved answers come back after a reload, and answers that do not fit the lesson break nothing", async () => {
  const reload = (x: unknown) => { cleanup(); store.replaceAll(store.clean(JSON.parse(JSON.stringify(x)))!); };
  store.saveGaps("embed", "build", { at: 1, typed: [["question", "number"], ["best"]], right: [["question", "number"]], shown: [0] });
  const before = saved();
  reload(store.get());
  expect(saved()).toEqual(before);
  await open();
  expect([title(), gap().value]).toEqual([two!.title, "best"]);
  for (const odd of ["x", { at: 7, typed: [null, 3], right: [["old"], ["code"]], shown: ["1", 99] }]) {
    reload({ v: 1, gaps: { embed: { build: odd } } });
    await open();
    expect(title()).toBe(one!.title);
  }
});
