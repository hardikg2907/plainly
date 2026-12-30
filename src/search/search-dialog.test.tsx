// @vitest-environment jsdom
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { SearchButton, SearchDialog } from "@/components/search-dialog";
import { Panels } from "@/frame/panels";
import Words from "@/views/words";

beforeAll(() => {
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  Element.prototype.scrollIntoView = () => {};
});
beforeEach(() => { history.replaceState(null, "", "/"); });
afterEach(() => { cleanup(); localStorage.clear(); delete document.documentElement.dataset.theme; });

const open = async () => {
  const user = userEvent.setup();
  await user.keyboard("{Meta>}k{/Meta}");
  return { user, box: await screen.findByRole("combobox") };
};
const chosen = () => screen.getAllByRole("option").find((o) => o.getAttribute("aria-selected") === "true");

it("opens with the keyboard, moves with the arrows and opens the result with Enter", async () => {
  render(<SearchDialog />);
  const { user, box } = await open();
  expect(document.activeElement).toBe(box);
  expect(within(screen.getByRole("listbox")).getByText("Your next step")).toBeTruthy();
  await user.type(box, "embeding");
  await waitFor(() => expect(chosen()?.textContent).toContain("Embeddings and vector search"));
  const first = chosen();
  await user.keyboard("{ArrowDown}");
  expect(chosen()).not.toBe(first);
  await user.keyboard("{ArrowUp}{Enter}");
  expect(location.pathname).toBe("/lesson/embed");
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
});

it("says so when nothing matches, and Escape gives the focus back", async () => {
  render(<><button type="button">Before</button><SearchDialog /></>);
  screen.getByText("Before").focus();
  const { user, box } = await open();
  await user.type(box, "zebra");
  expect(await screen.findByText("Nothing matches “zebra”.")).toBeTruthy();
  await user.keyboard("{Escape}");
  await waitFor(() => expect(document.activeElement).toBe(screen.getByText("Before")));
});

it("leaves other keys alone while it is closed", async () => {
  const seen: string[] = [];
  const listener = (e: KeyboardEvent) => { if (!e.defaultPrevented) seen.push(e.key); };
  render(<SearchDialog />);
  window.addEventListener("keydown", listener);
  await userEvent.setup().keyboard("1hk{Enter}{Backspace}{ArrowLeft}");
  window.removeEventListener("keydown", listener);
  expect(seen).toEqual(["1", "h", "k", "Enter", "Backspace", "ArrowLeft"]);
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("the word list filters, links to the lesson and marks the word from the address", async () => {
  // A dialog of an earlier test can close late and take the focus back, so this looks at where it went first.
  const focused: (string | null)[] = [];
  const listener = (e: FocusEvent) => { focused.push((e.target as Element).textContent); };
  document.addEventListener("focusin", listener);
  render(<Words id="chunk" />);
  await waitFor(() => expect(focused).toContain("Chunk"));
  document.removeEventListener("focusin", listener);
  const names = screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent!);
  expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, "en", { sensitivity: "base" })));
  await userEvent.setup().type(screen.getByLabelText("Find a word"), "overlap");
  await waitFor(() => expect(screen.getAllByRole("heading", { level: 3 })[0]?.textContent).toBe("Overlap"));
  expect(document.querySelector('a[href="/lesson/chunk"]')).toBeTruthy();
});

it("the button on a page opens the same box", async () => {
  render(<><SearchButton /><SearchDialog /></>);
  await userEvent.setup().click(screen.getByRole("button", { name: "Search" }));
  expect(await screen.findByRole("combobox")).toBeTruthy();
});

it("runs an action from the list", async () => {
  render(<><SearchDialog /><Panels path="/" /></>);
  const { user, box } = await open();
  await user.type(box, "dark mode");
  await waitFor(() => expect(chosen()?.textContent).toContain("Use the dark theme"));
  await user.keyboard("{Enter}");
  await waitFor(() => expect(document.documentElement.dataset.theme).toBe("dark"));
  const again = await open();
  await again.user.type(again.box, "shortcuts");
  await waitFor(() => expect(chosen()?.textContent).toContain("Show all keys"));
  await again.user.keyboard("{Enter}");
  expect(await screen.findByRole("dialog", { name: "Keys" })).toBeTruthy();
});
