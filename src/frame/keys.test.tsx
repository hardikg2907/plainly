// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it } from "vitest";
import { DRILLS } from "@/content/drills";
import { keysFor } from "./keys";
import { Panels } from "./panels";

afterEach(cleanup);
const texts = (path: string, steps = false, wide = true) => keysFor(path, { steps, wide }).flatMap((g) => g.keys.map((k) => k.text));

it("lists only the keys that work on the page", () => {
  expect(texts("/")).toEqual(["Search lessons and actions", "Open or close the side menu", "Turn sounds on or off", "Show this list", "Close a dialog or a small window"]);
  expect(texts("/", false, false)).not.toContain("Open or close the side menu");
  expect(texts("/lesson/rag", true)).toContain("Choose an answer");
  expect(texts("/lesson/rag")).not.toContain("Choose an answer");
  expect(texts("/lesson/rag")).toContain("Close the lesson");
  expect(texts("/lesson/rag")).not.toContain("Open or close the side menu");
  expect(texts("/follow/rag", true)).toEqual(["Go on", "Choose a reply", "Go back", "Close the round", "Search lessons and actions", "Turn sounds on or off", "Show this list", "Close a dialog or a small window"]);
  expect(texts("/follow/rag")).not.toContain("Choose a reply");
  expect(texts("/check")).toContain("Go to the course");
  expect(texts("/build")).not.toContain("Go to Practice");
  expect(texts("/build/help-centre")).toContain("Go to Practice");
  const code = DRILLS.find((d) => d.kind === "code")!, choose = DRILLS.find((d) => d.kind === "choose")!;
  expect(texts(`/drills/${code.id}`)).toContain("Leave the code box");
  expect(texts(`/drills/${choose.id}`)).not.toContain("Leave the code box");
  expect(texts(`/drills/${choose.id}`)).toContain("Go to Interview");
  expect(texts(`/drills/${code.id}`)).toContain("Go to Practice");
  expect(texts("/interview/rag")).toEqual(expect.arrayContaining(["Compare, from the answer box", "Go on", "Close the question"]));
  expect(texts("/interview/rag")).not.toContain("Open or close the side menu");
  expect(texts("/interview")).toContain("Open or close the side menu");
});

it("opens with ?, but not while the reader types, and gives the focus back", async () => {
  const user = userEvent.setup();
  render(<><input aria-label="Answer" /><button type="button">Here</button><Panels path="/" /></>);
  await user.type(screen.getByLabelText("Answer"), "why?");
  expect(screen.getByLabelText<HTMLInputElement>("Answer").value).toBe("why?");
  expect(screen.queryByRole("dialog")).toBeNull();
  await user.click(screen.getByText("Here"));
  await user.keyboard("?");
  expect(await screen.findByRole("dialog", { name: "Keys" })).toBeTruthy();
  await user.keyboard("{Escape}");
  await waitFor(() => expect(document.activeElement).toBe(screen.getByText("Here")));
});
