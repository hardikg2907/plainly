// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, afterEach, describe, expect, it } from "vitest";
import { calculation, parse, plain, splitAsk } from "@/lib/markup";
import { loadWords, RichText, unbroken } from "./rich-text";
import { loadPopover } from "@/components/lazy-popover";

beforeAll(() => Promise.all([loadPopover(), loadWords()]));
afterEach(cleanup);
globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} };

describe("text marks", () => {
  it("keeps a vector and a short sum on one line", () => {
    const held = (text: string) => unbroken(text).replaceAll("\u00a0", "_");
    expect(held("The key is [2, 0, 0, 0] for it.")).toBe("The key is [2,_0,_0,_0] for it.");
    expect(held("new = x + the sum of weight × value")).toBe("new_=_x + the sum of weight_×_value");
    expect(held("softmax(Q·Kᵀ ÷ √d) · V.")).toBe("softmax(Q·Kᵀ_÷_√d)_·_V.");
    expect(held("It is 2×2 + 0×0 + 0×0 + 0×0 = 4, so")).toBe("It is 2×2_+_0×0_+_0×0_+_0×0_=_4, so");
    expect(held("0.665×4 + 0.09×0 + 0.245×0 = 2.66.")).toBe("0.665×4_+_0.09×0_+_0.245×0_=_2.66.");
    expect(held("x = 100000 + 200000 + 300000 + 400000 + 500000")).toContain(" + ");
  });
  it("splits a question from its situation", () => {
    expect(splitAsk("Which one do you take?")).toEqual(["", "Which one do you take?"]);
    expect(splitAsk("A judge has TPR 80%. It costs 0.5 cents. Do you take it?")).toEqual(["A judge has TPR 80%. It costs 0.5 cents.", "Do you take it?"]);
    expect(splitAsk("The ranks are 1 and 3. What is the MRR? Give two decimal places.")).toEqual(["The ranks are 1 and 3.", "What is the MRR? Give two decimal places."]);
    expect(splitAsk("A customer asks: “Is it free?” Click the page with the answer.")).toEqual(["A customer asks: “Is it free?”", "Click the page with the answer."]);
  });
  it("knows a line that is only a calculation", () => {
    expect(calculation("56 ÷ 70 = 0.80")).toEqual(["56 ÷ 70 =", "0.80"]);
    expect(calculation("(0.76 + 0.80 − 1) ÷ (0.90 + 0.80 − 1) = 0.80")?.[1]).toBe("0.80");
    for (const text of ["So 56 ÷ 70 = 0.80", "56 ÷ 70 = 0.80, so 80% are good.", "3 = 3", "80%"]) expect(calculation(text), text).toBeNull();
  });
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
