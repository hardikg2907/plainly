import type { Lesson } from "@/content/types";
import { dayKey } from "@/lib/dates";
import type { Draft, Progress } from "@/lib/store";
import { indexOf } from "./place";

/** One segment of the bar. `step` is the place of the step where it starts, from 1, and `stage` is its place in the ending. */
export interface LessonPart { title: string; step: number; keep?: string; stage?: "write" | "cases" }

export const partList = (lesson: Lesson): LessonPart[] => [
  ...lesson.steps.flatMap((s, i) => (s.kind === "show" ? [{ title: s.title, step: i + 1, keep: s.keep }] : [])),
  { title: "Your answer", step: lesson.steps.length + 1, stage: "write" },
  { title: "The three cases", step: lesson.steps.length + 1, stage: "cases" },
];

/** Does a part end with this step? The next idea, or the ending, begins after it. The first screen is no part. */
export const endsPart = (lesson: Lesson, step: number) => step > 0 && (lesson.steps[step]?.kind ?? "show") === "show";

/** The number of parts that the reader has seen, from the first one on. A finished lesson is open everywhere. */
export function reached(lesson: Lesson, p: Pick<Progress, "lessons" | "drafts">) {
  const saved = p.lessons[lesson.id], draft = p.drafts[`l-${lesson.question}`];
  const parts = partList(lesson);
  if (saved?.done) return parts.length;
  return parts.filter((x) => x.step <= indexOf(lesson, saved?.step) && (x.stage !== "cases" || draft?.stage === "cases" || draft?.stage === "done" || Boolean(draft?.picks.length))).length;
}

/** The ending at one of its two parts. The words and the answered cases stay. */
export const openEnding = (old: Draft | undefined, stage: "write" | "cases", text = ""): Draft => ({ day: dayKey(), text, set: 0, picks: [], ...old, stage, at: 0 });
