// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import Drawer from "./drawer";

afterEach(cleanup);

it("closes for the page that is already open, and stays until another page is there", async () => {
  history.replaceState(null, "", "/words");
  const change = vi.fn();
  render(<Drawer path="/words" marked="/words" open onOpenChange={change} onClosed={() => {}} />);
  await userEvent.click(screen.getByRole("link", { name: "Progress" }));
  expect(change).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole("link", { name: "Words" }));
  expect(change).toHaveBeenCalledWith(false);
});
