import { LESSON_LIST as LESSONS } from "@/content/outline";
import type { Progress } from "@/lib/store";

export const draftKey = (question: string) => `i-${question}`;

export type Tried = "new" | "tried" | "followed";
/** How far the reader got with the question of a lesson. Words count, and so does a comparison of an answer that was only said. */
export function triedOf(p: Progress, lesson: { id: string; question: string }): Tried {
  const round = p.rounds[lesson.id], draft = p.drafts[draftKey(lesson.question)];
  if (round?.days.length) return "followed";
  return round?.picks.length || (draft && (draft.stage !== "write" || draft.text.trim())) ? "tried" : "new";
}

/** In the order of the lessons. */
export const questionAfter = (question: string) => { const at = LESSONS.findIndex((l) => l.question === question); return at < 0 ? undefined : LESSONS[at + 1]; };
