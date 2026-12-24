// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { Checkbox } from "./checkbox";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "./dialog";

afterEach(cleanup);

it("a button gives its look to a link, and both click handlers run", async () => {
  const outer = vi.fn(), inner = vi.fn();
  render(<Button asChild className="px-7" onClick={outer}><a href="#/x" className="mt-4" onClick={inner}>Go</a></Button>);
  const link = screen.getByRole("link", { name: "Go" });
  expect(link.className).toContain("rounded-full");
  expect(link.className).toContain("px-7");
  expect(link.className).not.toContain("px-5");
  expect(link.className).toContain("mt-4");
  expect(link.getAttribute("type")).toBeNull();
  await userEvent.click(link);
  expect([outer, inner].map((f) => f.mock.calls.length)).toEqual([1, 1]);
});

const Sample = () => (
  <Dialog>
    <DialogTrigger>Open it</DialogTrigger>
    <DialogContent>
      <DialogTitle>Title</DialogTitle>
      <DialogDescription>Text</DialogDescription>
      <DialogClose asChild><Button>Done</Button></DialogClose>
    </DialogContent>
  </Dialog>
);

it.each([["Escape", () => userEvent.keyboard("{Escape}")], ["its own button", () => userEvent.click(screen.getByText("Done"))], ["the cross", () => userEvent.click(screen.getByText("Close"))]])("a dialog has a name, closes with %s and gives the focus back", async (_, close) => {
  render(<Sample />);
  const trigger = screen.getByText("Open it");
  await userEvent.click(trigger);
  const dialog = screen.getByRole("dialog", { name: "Title", description: "Text" });
  expect(dialog.contains(document.activeElement)).toBe(true);
  await close();
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  await waitFor(() => expect(document.activeElement).toBe(trigger));
});

it("a checkbox keeps its tick in the page, so only its line moves", async () => {
  render(<Checkbox aria-label="Said it" />);
  const box = screen.getByRole("checkbox");
  await userEvent.click(box);
  expect(box.getAttribute("data-state")).toBe("checked");
  expect(box.querySelector("path")).toBeTruthy();
});

it("the last of two animations wins", () => {
  expect(cn("data-[state=open]:animate-pop-in", "data-[state=open]:animate-drop-in")).toBe("data-[state=open]:animate-drop-in");
});
