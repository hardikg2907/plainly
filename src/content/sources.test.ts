import { describe, expect, it } from "vitest";
import { LESSONS } from "./lessons";

describe("the sources", () => {
  it.each(LESSONS.map((l) => [l.id, l] as const))("%s has at least three, and each one says what it backs", (_, lesson) => {
    expect(lesson.sources.length).toBeGreaterThanOrEqual(3);
    for (const s of lesson.sources) {
      expect(new URL(s.url).protocol, s.title).toBe("https:");
      expect(s.backs.trim(), s.title).not.toBe("");
    }
  });

  it.each(LESSONS.map((l) => [l.id, l] as const))("%s names no address twice", (_, lesson) => {
    const urls = [...lesson.sources, ...lesson.links].map((s) => s.url);
    expect(new Set(urls).size).toBe(urls.length);
  });
});
