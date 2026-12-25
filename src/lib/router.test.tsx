// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Suspense, use } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { Link } from "@/components/link";
import { cameBack, go, movement, openOld, startAt, usePath } from "./router";

beforeEach(() => { history.replaceState(null, "", "/"); vi.stubGlobal("scrollY", 0); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
const Show = () => <p>{usePath().shown}</p>;
const settle = () => act(async () => { await new Promise((r) => setTimeout(r, 30)); });

it("follows the address", async () => {
  render(<Show />);
  expect(screen.getByText("/")).toBeTruthy();
  go("/words");
  await settle();
  expect(screen.getByText("/words")).toBeTruthy();
});

it("comes back to the place where the reader left each page, and starts a new page at the top", async () => {
  render(<Show />);
  vi.stubGlobal("scrollY", 274);
  go("/words");
  await settle();
  expect([startAt(), cameBack()]).toEqual([0, false]);
  vi.stubGlobal("scrollY", 90);
  history.back();
  await settle();
  expect(screen.getByText("/")).toBeTruthy();
  expect([startAt(), cameBack()]).toEqual([274, true]);
  history.forward();
  await settle();
  expect(startAt()).toBe(90);
  go("/practice");
  await settle();
  expect([startAt(), cameBack()]).toEqual([0, false]);
});

it("adds no entry to the history for the page that is open", async () => {
  render(<Show />);
  const before = history.length;
  go("/");
  expect(history.length).toBe(before);
});

it.each([["/#/lesson/rag", "/lesson/rag"], ["/#/", "/"], ["/#/start", "/"], ["/start", "/"], ["/words/", "/words/"], ["/#/words/rag/", "/words/rag"]])("opens the old address %s", (old, to) => {
  history.replaceState(null, "", old);
  openOld();
  expect(location.pathname + location.hash).toBe(to);
});

it("follows an old address that is typed into an open tab", async () => {
  render(<Show />);
  location.hash = "#/words";
  await settle();
  expect(screen.getByText("/words")).toBeTruthy();
  expect(location.hash).toBe("");
});

it.each(["//evil.example/x", "//evil/x", "/\\evil.example"])("never leaves the site for %s", (to) => {
  history.replaceState(null, "", "/");
  location.hash = `#${to}`;
  openOld();
  expect(location.origin).toBe("http://localhost:3000");
});

it("leaves a click for a new tab to the browser", async () => {
  const user = userEvent.setup(), seen: boolean[] = [];
  const see = (e: Event) => { seen.push(e.defaultPrevented); e.preventDefault(); };
  addEventListener("click", see);
  render(<Link to="/words">Words</Link>);
  await user.keyboard("{Meta>}");
  await user.click(screen.getByRole("link"));
  await user.keyboard("{/Meta}");
  expect(location.pathname).toBe("/");
  await user.click(screen.getByRole("link"));
  expect(location.pathname).toBe("/words");
  expect(seen).toEqual([false, true]);
  removeEventListener("click", see);
});

it("steps into a lesson, steps out of it, and turns between other pages", () => {
  expect(movement("/", "/lesson/rag")).toBe("step-in");
  expect(movement("/lesson/rag", "/")).toBe("step-out");
  expect(movement("/", "/drills")).toBe("page");
  expect(movement("/lesson/rag", "/lesson/embed")).toBe("page");
});

it("names the page that the reader asked for at once, and shows it when it is ready", async () => {
  let ready = () => {};
  const words = new Promise<void>((r) => { ready = r; });
  const Page = ({ path }: { path: string }) => { if (path === "/words") use(words); return <p>{path} is here</p>; };
  const Both = () => { const { shown, wanted } = usePath(); return <><i>{wanted}</i><Suspense><Page path={shown} /></Suspense></>; };
  render(<Both />);
  await act(async () => go("/words"));
  expect(screen.getByText("/words")).toBeTruthy();
  expect(screen.getByText("/ is here")).toBeTruthy();
  await act(async () => ready());
  expect(screen.getByText("/words is here")).toBeTruthy();
});
