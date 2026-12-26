import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CHAPTERS, LESSONS } from "./lessons";
import { PLANNED } from "./planned";
import { QUESTIONS } from "./questions";

/** The chapters of docs/SYLLABUS.md, read from their tables. The optional lessons stand under a heading without a number. */
const plan = readFileSync("docs/SYLLABUS.md", "utf8").split(/^## /m).flatMap((part) => {
  const head = /^\d+\. (.+) \(`([a-z]+)`\)\n(.+)\.\n/.exec(part);
  if (!head) return [];
  const lessons = [...part.matchAll(/^\| `([a-z]+)` \| \*\*(.+?)\*\*<br>(.+?) \| (.+?) \|/gm)].map(([, id, title, line, question]) => ({ id, title, line, question }));
  return [{ id: head[2]!, title: head[1]!, line: head[3]!, lessons }];
});

describe("the chapters", () => {
  it("are the seven chapters of the syllabus, in its order", () => {
    expect(plan).toHaveLength(7);
    expect(CHAPTERS.map(({ id, title, line }) => ({ id, title, line }))).toEqual(plan.map(({ id, title, line }) => ({ id, title, line })));
  });
  it.each(plan.map((c) => [c.id, c] as const))("%s has the lessons and the questions of the syllabus", (id, { lessons }) => {
    expect(lessons.length).toBeGreaterThan(0);
    if (CHAPTERS.find((c) => c.id === id)!.ready) {
      const written = LESSONS.filter((l) => l.chapter === id).map((l) => ({ id: l.id, title: l.title, line: l.line, question: QUESTIONS.find((q) => q.id === l.question)!.text }));
      expect(written, `The lessons of "${id}", in order.ts and in their files, must be the rows of docs/SYLLABUS.md.`).toEqual(lessons);
      expect(PLANNED[id], `"${id}" is ready, so take it out of src/content/planned.ts.`).toBeUndefined();
    } else expect(PLANNED[id]!.lessons, `"${id}" is not ready, so src/content/planned.ts holds all its lessons until every one is written.`).toEqual(lessons);
  });
  it("a planned question never has the id of a written one", () => {
    const written = QUESTIONS.map((q) => q.id);
    for (const l of Object.values(PLANNED).flatMap((c) => c.lessons)) expect(written, `"${l.id}" is written now, so take it out of src/content/planned.ts.`).not.toContain(l.id);
  });
});
