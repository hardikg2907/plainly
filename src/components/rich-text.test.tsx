// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, afterEach, describe, expect, it } from "vitest";
import { parse, plain } from "@/lib/markup";
import { loadWords, RichText } from "./rich-text";
import { loadPopover } from "@/components/lazy-popover";

beforeAll(() => Promise.all([loadPopover(), loadWords()]));
afterEach(cleanup);
globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} };

describe("text marks", () => {
  it("reads bold, code and words, also inside bold", () => {
    expect(parse("a **b [[rag|c]]** `<=>` [[context-window]]")).toEqual([
      { t: "text", v: "a " },
      { t: "bold", parts: [{ t: "text", v: "b " }, { t: "word", id: "rag", v: "c" }] },
      { t: "text", v: " " },
      { t: "code", v: "<=>" },
      { t: "text", v: " " },
      { t: "word", id: "context-window", v: "context window" },
    ]);
    expect(plain("**RAG** is [[rag|this]].")).toBe("RAG is this.");
  });
  it("never makes HTML from the text", () => {
    const { container } = render(<RichText text="<img src=x onerror=alert(1)> **<b>**" />);
    expect(container.querySelector("img, b")).toBeNull();
    expect(container.textContent).toContain("<img src=x");
  });
  it("opens the meaning of a word", async () => {
    render(<RichText text="Use [[rag|RAG]]." />);
    await userEvent.click(screen.getByRole("button", { name: "RAG" }));
    expect(screen.getByText(/Retrieval-augmented generation/)).toBeTruthy();
  });
  it("keeps the sign after a word on the line of the word", () => {
    const { container } = render(<RichText text="Use [[rag|RAG]], and **[[rag|RAG]].**" />);
    expect(container.textContent).toBe("Use RAG, and RAG.");
    expect(screen.getAllByRole("button", { name: "RAG" }).map((b) => b.parentElement!.textContent)).toEqual(["RAG,", "RAG."]);
  });
  it("shows a word as plain text where a second control is not allowed", () => {
    render(<RichText text="[[rag|RAG]]" words={false} />);
    expect(screen.queryByRole("button")).toBeNull();
  });
});
