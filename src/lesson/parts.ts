import type { Lesson } from "@/content/types";
import { dayKey } from "@/lib/dates";
import type { Draft, Progress } from "@/lib/store";
import { beginsPart, indexOf, restAt } from "./place";

/** One segment of the bar. `step` is the place of the step where it starts, from 1. */
export interface LessonPart { title: string; step: number; keep?: string; /** The name of a step where the reader writes code. */ build?: string; /** The three cases after the last step. */ cases?: true }

export const partList = (lesson: Lesson): LessonPart[] => [
  ...lesson.steps.flatMap((s, i): LessonPart[] => (s.kind === "show" ? [{ title: s.title, step: i + 1, keep: s.keep }] : s.kind === "build" ? [{ title: s.title, step: i + 1, keep: s.keep, build: s.id }] : [])),
  { title: "The three cases", step: lesson.steps.length + 1, cases: true },
];

export interface PartGroup { name: string; /** The place of its first part, from 0. */ from: number; parts: LessonPart[] }
/** The two halves of a lesson with a place to stop. Any other lesson has one group without a name. */
export function groupsOf(lesson: Lesson): PartGroup[] {
  const all = partList(lesson), rest = restAt(lesson), from = all.findIndex((p) => p.step > rest);
  return rest ? [{ name: "The idea", from: 0, parts: all.slice(0, from) }, { name: "How it works", from, parts: all.slice(from) }] : [{ name: "", from: 0, parts: all }];
}

/** Does a part end with this step? The next idea, the place to stop or the ending comes after it. The first screen is no part. */
export function endsPart(lesson: Lesson, step: number) {
  const next = lesson.steps[step]?.kind;
  return step > 0 && step !== restAt(lesson) && (next === undefined || next === "rest" || beginsPart(next));
}

/** The number of parts that the reader has seen, from the first one on. A finished lesson is open everywhere. */
export function reached(lesson: Lesson, p: Pick<Progress, "lessons">) {
  const saved = p.lessons[lesson.id], parts = partList(lesson);
  return saved?.done ? parts.length : parts.filter((x) => x.step <= indexOf(lesson, saved?.step)).length;
}

/** The ending at its first case. The answered cases stay. */
export const openCases = (old: Draft | undefined): Draft => ({ day: dayKey(), text: "", set: 0, picks: [], ...old, stage: "cases", at: 0 });
