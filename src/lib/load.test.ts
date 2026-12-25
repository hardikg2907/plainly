import { expect, it, vi } from "vitest";
import { keep } from "./load";

it("loads each id once, and marks a finished load so that React does not wait for it", async () => {
  const load = vi.fn((id: string) => Promise.resolve(id.toUpperCase())), get = keep(load);
  const first = get("a");
  expect(get("a")).toBe(first);
  await first;
  expect(first).toMatchObject({ status: "fulfilled", value: "A" });
  await get("b");
  expect(load.mock.calls).toEqual([["a"], ["b"]]);
});

it("keeps a failed load for a moment, and then tries again", async () => {
  vi.useFakeTimers();
  const load = vi.fn(() => Promise.reject(new Error("gone"))), get = keep(load);
  await expect(get("a")).rejects.toThrow("gone");
  await expect(get("a")).rejects.toThrow("gone");
  expect(load).toHaveBeenCalledTimes(1);
  vi.advanceTimersByTime(1000);
  await expect(get("a")).rejects.toThrow("gone");
  expect(load).toHaveBeenCalledTimes(2);
  vi.useRealTimers();
});
