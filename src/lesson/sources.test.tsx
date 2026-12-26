// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { LESSONS } from "@/content/lessons";
import { Further } from "./what-you-have";

afterEach(cleanup);

it("keeps the sources closed under “Go further”, and names what each one backs", () => {
  const lesson = LESSONS[0]!;
  render(<Further lesson={lesson} />);
  const box = screen.getByText("Sources").closest("details")!;
  expect(box.open).toBe(false);
  expect(screen.getByRole("heading", { name: "Go further" }).closest("section")!.contains(box)).toBe(true);
  for (const s of lesson.sources) {
    const link = within(box).getByText(s.title).closest("a")!;
    expect(link.getAttribute("href")).toBe(s.url);
    expect(link.rel).toBe("noopener noreferrer");
    expect(within(box).getByText(new RegExp(s.backs.slice(0, 30)))).toBeTruthy();
  }
});
