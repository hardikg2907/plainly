// @vitest-environment jsdom
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { lesson } from "@/content/lessons/testset";
import { bare } from "@/lib/markup";
import { excerpt, HelpPage, Order, Quote } from "./reply-parts";

describe("the shared parts for replies", () => {
  it("shows that a reply is cut, at each end where it is", () => {
    const reply = "Yes. You have **19 days** left. Thank you.";
    expect(excerpt(reply, "Yes.")).toBe("Yes. …");
    expect(excerpt(reply, "19 days left")).toBe("… 19 days left …");
    expect(excerpt(reply, "Thank", "you.")).toBe("… Thank you.");
    expect(() => excerpt(reply, "20 days")).toThrow();
  });

  it("keeps the mark in a short quote", () => {
    const { getByLabelText } = render(<Quote of="We can give you a code today." find="give you a code" tone="bad" />);
    expect(getByLabelText("wrong")).toBeTruthy();
  });

  it("shows each place where a page or an order is cut", () => {
    const page = "# Title\n\n## One\nFirst.\n\n## Two\nSecond.\n\n## Three\nThird.";
    expect(render(<HelpPage page={page} only={["Two"]} />).container.textContent).toBe("help page: Title…Second.…");
    expect(render(<Order text={"a\nb\nc"} keep={(line) => line === "c"} />).container.textContent).toBe("order…c");
  });

  it("leaves no layout sign in a line that a screen reader says", () => {
    expect(bare("# Title\n\n## Head\nA **bold** word.\n*   a point")).toBe("Title Head A bold word. a point");
    const lines = lesson.steps.flatMap((s) => ("beats" in s ? s.beats.map((b) => b.pic ?? "") : []));
    expect(lines.filter((line) => /\*|(^| )#+ /.test(line))).toEqual([]);
  });
});
