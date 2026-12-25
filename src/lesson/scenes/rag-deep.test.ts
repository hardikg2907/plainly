import { describe, expect, it } from "vitest";
import pages from "../../../public/data/rag_pages.json";
import alone from "../../data/rag-alone.json";
import counted from "../../data/rag-tokens.json";
import { data } from "../../lib/search";

describe("the data of the second half", () => {
  it("holds the real pages that the reader’s code gets", () => {
    for (const [title, body] of Object.entries(pages)) expect(data.pages.find((p) => p.title === title)?.body).toBe(body);
  });
  it("has an answer with and without the page for each question", () => {
    expect(alone.rows.map((r) => r.question)).toEqual(data.questions.map((q) => q.question));
    expect(alone.rows.every((r) => r.alone && r.page)).toBe(true);
  });
  // The text says these by name, so a new run must not change them without a new reading.
  it("has the answers that the text describes", () => {
    const codes = alone.rows.filter((r) => r.kind === "code");
    expect(codes.filter((r) => !r.alone.includes("model number")).map((r) => r.alone)).toEqual([expect.stringContaining("cleaning agent")]);
    expect(codes.find((r) => r.question.includes("E-781"))!.alone).toContain("monitor arm");
    expect(alone.rows.find((r) => r.question.startsWith("How heavy"))!.page).toContain("more than 10 kg will only be shipped by freight");
  });
  it("counts the tokens of every page once", () => {
    expect(counted.plain.pages + counted.codes.pages).toBe(data.pages.length);
    expect(counted.all.words).toBe(data.pages.reduce((n, p) => n + p.body.split(/\s+/).filter(Boolean).length, 0));
  });
});
