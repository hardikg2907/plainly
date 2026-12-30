// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { Stats } from "@/components/stats";
import { LESSON_LIST } from "@/content/outline";
import { empty, get, type Progress, replaceAll, useProgress } from "@/lib/store";
import { toRecord } from "./changes";
import { say, useAccount, watchAccount } from "./state";
import { quietly } from "./sync";

vi.mock("@/lib/login", () => ({ LOGIN: true }));
beforeEach(() => { localStorage.clear(); replaceAll(empty()); });
afterEach(cleanup);

const [a, b] = LESSON_LIST as [(typeof LESSON_LIST)[number], (typeof LESSON_LIST)[number]];
const withLessons = (...ids: string[]): Progress => ({ ...get(), lessons: Object.fromEntries(ids.map((id) => [id, { step: "", done: "2026-12-29" }])) });

it("an open page shows the lesson of another device without its movement, and moves for an own one", () => {
  const news: number[] = [];
  function Page() {
    const p = useProgress();
    // Also a state that React shows only for a moment counts.
    return <div ref={(el) => { if (el) news.push(el.querySelectorAll(".new-count").length); }}><Stats p={p} /></div>;
  }
  const { container } = render(<Page />);
  const next = withLessons(a.id);
  act(() => { quietly(toRecord({ ...get(), work: {} }), toRecord({ ...next, work: {} })); replaceAll(next); });
  expect(container.textContent).toMatch(/1 of/);
  expect(news.every((n) => n === 0)).toBe(true);
  act(() => { replaceAll(withLessons(a.id, b.id)); });
  expect(container.querySelectorAll(".new-count")).toHaveLength(1);
});

it("says who is signed in and how it stands", () => {
  watchAccount();
  const Who = () => { const who = useAccount(); return <p>{who ? `${who.email} ${who.kind}` : "nobody"}</p>; };
  render(<Who />);
  expect(screen.getByText("nobody")).toBeTruthy();
  const account = { tag: "t", email: "ann@example.com", version: 1, synced: 0, base: {}, clock: 0 };
  act(() => { localStorage.setItem("plainly.account", JSON.stringify({ ...account, ended: 5 })); dispatchEvent(new StorageEvent("storage", { key: "plainly.account" })); });
  expect(screen.getByText("ann@example.com ended")).toBeTruthy();
  act(() => { localStorage.setItem("plainly.account", JSON.stringify(account)); say("offline"); });
  expect(screen.getByText("ann@example.com offline")).toBeTruthy();
});
