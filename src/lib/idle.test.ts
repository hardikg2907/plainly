// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";

let whenIdle: typeof import("./idle").whenIdle, holdIdle: typeof import("./idle").holdIdle;
const line = (connection: object | undefined) => Object.defineProperty(navigator, "connection", { value: connection, configurable: true });
/** A load that takes `ms`, and writes its name when it starts. */
const load = (name: string, ms: number, log: string[]) => () => { log.push(name); return new Promise((r) => setTimeout(r, ms)); };

beforeEach(async () => {
  vi.resetModules();
  vi.useFakeTimers();
  vi.spyOn(document, "readyState", "get").mockReturnValue("complete");
  ({ whenIdle, holdIdle } = await import("./idle"));
});
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); line(undefined); });

it("starts when the page is quiet, and loads one thing at a time", async () => {
  const log: string[] = [];
  whenIdle(load("a", 300, log)); whenIdle(load("b", 300, log));
  await vi.advanceTimersByTimeAsync(900);
  expect(log).toEqual([]);
  await vi.advanceTimersByTimeAsync(200);
  expect(log).toEqual(["a"]);
  await vi.advanceTimersByTimeAsync(400);
  expect(log).toEqual(["a", "b"]);
});

it("waits while a page is on its way, and starts again after it", async () => {
  const log: string[] = [];
  whenIdle(load("a", 10, log));
  holdIdle(true);
  await vi.advanceTimersByTimeAsync(5000);
  expect(log).toEqual([]);
  holdIdle(false);
  await vi.advanceTimersByTimeAsync(1100);
  expect(log).toEqual(["a"]);
});

it("forgets what the last page wanted, and goes on after a failed load", async () => {
  const log: string[] = [];
  whenIdle(load("old", 10, log))();
  whenIdle(() => { log.push("fails"); return Promise.reject(new Error("no")); });
  whenIdle(load("b", 10, log));
  await vi.advanceTimersByTimeAsync(1200);
  expect(log).toEqual(["fails", "b"]);
});

it.each([["saves data", { saveData: true, effectiveType: "4g" }], ["is slow", { effectiveType: "3g" }]])("loads only what is needed on a line that %s", async (_, connection) => {
  line(connection);
  const log: string[] = [];
  whenIdle(load("guess", 10, log)); whenIdle(load("messages", 10, log), true);
  await vi.advanceTimersByTimeAsync(3000);
  expect(log).toEqual(["messages"]);
});

it("stops guessing after a load that took long, in a browser that does not tell the speed", async () => {
  const log: string[] = [];
  whenIdle(load("a", 1500, log)); whenIdle(load("guess", 10, log)); whenIdle(load("messages", 10, log), true);
  await vi.advanceTimersByTimeAsync(5000);
  expect(log).toEqual(["messages", "a"]);
});

it("loads what is needed right after the page, before a guess", async () => {
  const log: string[] = [];
  whenIdle(load("guess", 10, log)); whenIdle(load("messages", 10, log), true);
  await vi.advanceTimersByTimeAsync(100);
  expect(log).toEqual(["messages"]);
  await vi.advanceTimersByTimeAsync(1100);
  expect(log).toEqual(["messages", "guess"]);
});
