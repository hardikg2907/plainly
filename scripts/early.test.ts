// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { beforeEach, expect, it, vi } from "vitest";

const source = readFileSync(`${process.cwd()}/public/early.js`, "utf8");
const html = document.documentElement;
const replace = vi.fn();
/** Runs the file as the browser does before the first paint. */
function visit(pathname: string, saved: Record<string, string> = {}, hash = "") {
  localStorage.clear();
  for (const [key, value] of Object.entries(saved)) localStorage.setItem(key, value);
  new Function("location", source)({ pathname, hash, replace });
}
beforeEach(() => { replace.mockClear(); html.removeAttribute("style"); for (const key of Object.keys(html.dataset)) delete html.dataset[key]; });

it("sets the saved theme and the small menu", () => {
  visit("/", { "plainly.theme": "dark", "plainly.menu": "small" });
  expect([html.dataset.theme, html.dataset.menu, html.dataset.saved]).toEqual(["dark", "small", undefined]);
  visit("/", { "plainly.theme": "<script>" });
  expect(html.dataset.theme).toBe("dark");
});

const progress = JSON.stringify({ v: 1, lessons: { rag: { step: 2, done: null } } });
it.each([
  ["a new reader", "/", {}, false],
  ["a reader with progress", "/", { "plainly.v1": progress }, true],
  ["a lesson that is under way", "/lesson/rag", { "plainly.v1": progress }, true],
  ["a lesson that is new to them", "/lesson/embed", { "plainly.v1": progress }, false],
  ["a broken value", "/", { "plainly.v1": "{" }, true],
  ["a drill with saved text", "/drills/explain-rag", { "plainly.draft.explain-rag": "x" }, true],
  ["another drill", "/drills/two-models", { "plainly.draft.explain-rag": "x" }, false],
])("hides the reader's own parts for %s: %s", (_, path, saved, hidden) => {
  visit(path, saved);
  expect(html.dataset.saved !== undefined).toBe(hidden);
});

it("shows the written page after all when the app can't load", () => {
  visit("/", { "plainly.v1": progress });
  const script = document.head.appendChild(document.createElement("script"));
  script.dispatchEvent(new Event("error"));
  expect(html.dataset.saved).toBeUndefined();
});

it.each([["#/lesson/rag", "/lesson/rag"], ["#//evil", "/evil"]])("opens the old address %s, and shows nothing of the wrong page", (hash, to) => {
  visit("/", {}, hash);
  expect(replace).toHaveBeenCalledWith(to);
  expect(html.style.visibility).toBe("hidden");
});
it.each(["", "#/", "#ask", "#//evil.example/x"])("stays for %s", (hash) => {
  visit("/", {}, hash);
  expect(replace).not.toHaveBeenCalled();
});

it.each([
  ["/words/embedding", "navigate", 1], ["/build", "navigate", 1], ["/words/embedding", "reload", 0], ["/words/embedding", "back_forward", 0],
  ["/words", "navigate", 0], ["/practice", "navigate", 0], ["/build/help-centre", "navigate", 0],
])("%s after %s scrolls to its marked part %i times", (path, type, times) => {
  vi.spyOn(performance, "getEntriesByType").mockReturnValue([{ type }] as unknown as PerformanceEntryList);
  vi.spyOn(window, "requestAnimationFrame").mockImplementation((run) => { run(0); return 0; });
  const mark = document.body.appendChild(document.createElement("h2"));
  mark.dataset.arrive = "";
  mark.scrollIntoView = vi.fn();
  visit(path);
  expect(mark.scrollIntoView).toHaveBeenCalledTimes(times);
  mark.remove();
  vi.restoreAllMocks();
});

it("keeps a press on a button of the written page, and no other press", () => {
  visit("/lesson/rag");
  document.body.innerHTML = '<div id="root" data-written="text"><p>Text</p><button>Copy</button><button><b>Copy</b></button></div>';
  document.querySelector("p")!.click();
  expect(html.dataset.pressed).toBeUndefined();
  document.querySelector("b")!.click();
  expect(html.dataset.pressed).toBe("1 Copy");
  delete html.dataset.pressed;
  delete document.getElementById("root")!.dataset.written;
  document.querySelector("b")!.click();
  expect(html.dataset.pressed).toBeUndefined();
});
