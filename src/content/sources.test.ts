import { describe, expect, it } from "vitest";
import { LESSONS } from "./lessons";

describe("the sources", () => {
  it.each(LESSONS.map((l) => [l.id, l] as const))("%s has three to six, and each one says what it backs", (_, lesson) => {
    expect(lesson.sources.length).toBeGreaterThanOrEqual(3);
    // The others stay in docs/SOURCES.md.
    expect(lesson.sources.length).toBeLessThanOrEqual(6);
    for (const s of lesson.sources) {
      expect(new URL(s.url).protocol, s.title).toBe("https:");
      expect(s.backs.trim(), s.title).not.toBe("");
    }
  });

  it.each(LESSONS.map((l) => [l.id, l] as const))("%s names no address twice in one list", (_, lesson) => {
    // A page can back a claim and also be worth reading, so the two lists can share one.
    for (const list of [lesson.sources, lesson.links]) expect(new Set(list.map((s) => s.url)).size).toBe(list.length);
  });
});
