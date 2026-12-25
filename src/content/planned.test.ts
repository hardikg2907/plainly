import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CHAPTERS, LESSONS } from "./lessons";
import { PLANNED } from "./planned";
import { QUESTIONS } from "./questions";

/** The chapters of docs/SYLLABUS.md, read from their tables. The optional lessons stand under a heading without a number. */
const plan = readFileSync("docs/SYLLABUS.md", "utf8").split(/^## /m).flatMap((part) => {
  const head = /^\d+\. (.+) \(`([a-z]+)`\)/.exec(part);
  if (!head) return [];
  const lessons = [...part.matchAll(/^\| `([a-z]+)` \| (.+?) \| (.+?) \|/gm)].map(([, id, title, question]) => ({ id, title, question }));
  return [{ id: head[2]!, title: head[1]!, lessons }];
});

describe("the chapters", () => {
  it("are the six chapters of the syllabus, in its order", () => {
    expect(plan).toHaveLength(6);
    expect(CHAPTERS.map(({ id, title }) => ({ id, title }))).toEqual(plan.map(({ id, title }) => ({ id, title })));
  });
  it.each(plan.map((c) => [c.id, c] as const))("%s has the lessons and the questions of the syllabus", (id, { lessons }) => {
    expect(lessons.length).toBeGreaterThan(0);
    if (CHAPTERS.find((c) => c.id === id)!.ready) {
      const written = LESSONS.filter((l) => l.chapter === id).map((l) => ({ id: l.id, title: l.title, question: QUESTIONS.find((q) => q.id === l.question)!.text }));
      expect(written).toEqual(lessons);
      expect(PLANNED[id]).toBeUndefined();
    } else expect(PLANNED[id]!.lessons).toEqual(lessons);
  });
  it("a planned question never has the id of a written one", () => {
    const written = QUESTIONS.map((q) => q.id);
    for (const l of Object.values(PLANNED).flatMap((c) => c.lessons)) expect(written).not.toContain(l.id);
  });
});
