import { describe, expect, it, vi } from "vitest";
import { files, metaOf, PATHS } from "../../scripts/agents";
import { HIDDEN_QUESTIONS, LESSON_LINES, QUESTION_LINES, questionOf } from "./lines";
import { HIDDEN_LESSONS, LESSON_LIST, lessonLine } from "./outline";

// One written lesson stands in a chapter that is not ready, as while a writer works on that chapter.
vi.mock("./lessons", async (real) => {
  const all = await real<typeof import("./lessons")>();
  const LESSONS = all.LESSONS.map((l) => (l.id === "rag" ? { ...l, chapter: "internals" } : l));
  return { ...all, LESSONS, lessonOf: (id: string) => LESSONS.find((l) => l.id === id) };
});

describe("a written lesson of a chapter that is not ready", () => {
  it("is in no list, and is still found by its address", () => {
    expect(HIDDEN_LESSONS.map((l) => l.id)).toContain("rag");
    expect(HIDDEN_QUESTIONS.map((q) => q.id)).toContain("rag");
    expect([...LESSON_LIST, ...LESSON_LINES, ...QUESTION_LINES].map((x) => x.id)).not.toContain("rag");
    expect([lessonLine("rag")?.id, questionOf("rag").id]).toEqual(["rag", "rag"]);
  });

  it("has its pages, which no search engine and no list of pages names", () => {
    for (const path of ["/lesson/rag", "/interview/rag", "/follow/rag"]) {
      expect(PATHS).toContain(path);
      expect(metaOf(path).robots).toBe("noindex");
    }
    const { "llms.txt": short, "llms-full.txt": full, "sitemap.xml": map } = files("https://example.com");
    for (const text of [short, full, map]) expect(text).not.toMatch(/lesson\/rag\b/);
  });
});
