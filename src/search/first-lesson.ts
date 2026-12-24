import { LESSONS } from "@/content/lessons";
import type { Lesson } from "@/content/types";

/** The first lesson, in course order, that explains each word. */
export function firstLessons(lessons: Lesson[]): Map<string, Lesson> {
  const out = new Map<string, Lesson>();
  for (const l of lessons)
    for (const m of JSON.stringify(l.steps).matchAll(/\[\[([a-z0-9-]+)(?:\|[^\]]+)?\]\]/g))
      if (!out.has(m[1]!)) out.set(m[1]!, l);
  return out;
}
export const FIRST_LESSON = firstLessons(LESSONS);
