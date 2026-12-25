import { CHAPTER_LIST as CHAPTERS, DRILL_LIST as DRILLS, LESSON_LIST as LESSONS, PROJECT_LIST as PROJECTS, QUESTION_LIST as QUESTIONS } from "@/content/outline";
import type { DrillLine as Drill, LessonLine as Lesson, ProjectLine as Project } from "@/content/outline";
import { addDays, dayKey, parseDay, weekday } from "@/lib/dates";
import { counted, dueNow, lastCold, type Mark, type Progress, readiness } from "@/lib/store";

export const ALL_IDS = QUESTIONS.map((q) => q.id);
/** Questions with a written lesson. Only these can come back. */
export const READY_IDS = QUESTIONS.filter((q) => q.parts.length > 0).map((q) => q.id);
/** Monday first. */
export const WEEK = [1, 2, 3, 4, 5, 6, 0];
/** Minutes for one question that came back: an answer and three cases. */
export const CHECK_MINUTES = 2;

/** From 0 to 100. Only the page of a return question still shows it. */
export const score = (p: Progress) => readiness(p, ALL_IDS);
export const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const longDay = (k: string) => parseDay(k).toLocaleDateString("en-GB", { day: "numeric", month: "long" });

const byDay = (p: Progress) => READY_IDS.filter((q) => p.due[q]).sort((a, b) => p.due[a]!.day.localeCompare(p.due[b]!.day));
/** Imported data can name a question that this site does not have, so unknown ids are dropped. */
export const dueIds = (p: Progress, today = dayKey()) => { const due = dueNow(p, today); return byDay(p).filter((q) => due.includes(q)); };
/** Questions that come back later, the soonest first. */
export const waitingIds = (p: Progress, today = dayKey()) => byDay(p).filter((q) => p.due[q]!.day > today);

export const isDone = (p: Progress, l: Lesson) => Boolean(p.lessons[l.id]?.done);
export const isHalf = (p: Progress, l: Lesson) => !isDone(p, l) && (p.lessons[l.id]?.step ?? 0) > 0;
/** The place in a lesson. The ending is one step more than the content has. */
export function placeIn(p: Progress, l: Lesson) {
  const of = l.steps.length + 1, at = Math.min(p.lessons[l.id]?.step ?? 0, of);
  return { at, of, left: Math.max(1, Math.round(l.minutes * (1 - at / of))) };
}
export const lessonsLeft = (p: Progress) => { const left = LESSONS.filter((l) => !isDone(p, l)); return [...left.filter((l) => isHalf(p, l)), ...left.filter((l) => !isHalf(p, l))]; };
export const isNew = (p: Progress) => !p.activeDays.length && !LESSONS.some((l) => isDone(p, l) || isHalf(p, l));
export const doneLessons = (p: Progress) => LESSONS.filter((l) => isDone(p, l));

/** The chapter where the reader is: the one with the next lesson, or the last written one when all are finished. */
export const currentChapter = (p: Progress) => CHAPTERS.find((c) => c.id === (lessonsLeft(p)[0] ?? LESSONS.at(-1)!).chapter)!;
export const lessonsIn = (chapter: string) => LESSONS.filter((l) => l.chapter === chapter);
export function chapterCount(p: Progress, chapter: string) {
  const lessons = lessonsIn(chapter);
  return { done: lessons.filter((l) => isDone(p, l)).length, of: lessons.length };
}
export const drillsIn = (chapter: string) => { const ids = lessonsIn(chapter).map((l) => l.id); return DRILLS.filter((d) => ids.includes(d.lesson)); };
export const projectsIn = (chapter: string) => PROJECTS.filter((x) => x.chapter === chapter);

const drillOpen = (p: Progress, d: Drill) => Boolean(p.lessons[d.lesson]?.done) && !p.drills[d.id];
/** Drills that wait for the reader, because their lesson is finished. */
export const drillsReady = (p: Progress, drills = DRILLS) => drills.filter((d) => drillOpen(p, d));
/** Imported data can hold ticks that no longer exist, so only real items count. */
export const ticksOf = (p: Progress, x: Project) => x.must.filter((i) => p.projects[x.id]?.includes(i)).length;

export type Next =
  | { kind: "welcome" }
  | { kind: "check"; ids: string[] }
  | { kind: "lesson"; lesson: Lesson; half: boolean }
  | { kind: "drill"; drill: Drill }
  | { kind: "project"; project: Project }
  | { kind: "wait"; day: string | null };

/** The one thing to do now. Lessons come first, and a question that is back stands next to them until they are finished. */
export function nextStep(p: Progress, today = dayKey()): Next {
  if (isNew(p)) return { kind: "welcome" };
  const lesson = lessonsLeft(p)[0];
  if (lesson) return { kind: "lesson", lesson, half: isHalf(p, lesson) };
  const ids = dueIds(p, today);
  if (ids.length) return { kind: "check", ids };
  const drill = DRILLS.find((d) => !p.drills[d.id]);
  if (drill) return { kind: "drill", drill };
  const project = PROJECTS.find((x) => ticksOf(p, x) < x.must.length);
  if (project) return { kind: "project", project };
  const soon = waitingIds(p, today)[0];
  return { kind: "wait", day: soon ? p.due[soon]!.day : null };
}

export const mondayOf = (day: string) => addDays(day, -((weekday(day) + 6) % 7));

export interface WeekDay { day: string; done: boolean; planned: boolean; due: number }
/** Monday to Sunday. A question stands on the day when it comes back, whether or not that is a study day. One that waited stands on today. */
export function week(p: Progress, today = dayKey()): WeekDay[] {
  const back = byDay(p).map((q) => (p.due[q]!.day < today ? today : p.due[q]!.day));
  return WEEK.map((_, i) => {
    const day = addDays(mondayOf(today), i);
    return { day, done: day <= today && p.activeDays.includes(day), planned: p.planDays.includes(weekday(day)), due: back.filter((d) => d === day).length };
  });
}

/** Every saved answer to one question, the oldest first. The first one was given right after the lesson. */
export const answersOf = (p: Progress, q: string): Mark[] => [...(p.marks[q] ?? [])].sort((a, b) => a.day.localeCompare(b.day));

export type State = "unwritten" | "new" | "learned" | "remembered";
export const STATE_NAMES: Record<State, string> = { unwritten: "Planned", new: "Not started", learned: "Lesson finished", remembered: "Remembered" };

const isRemembered = (p: Progress, question: string) => { const cold = lastCold(p, question); return cold !== null && cold.got === cold.of; };
/** Remembered means that every case was right on the newest return day. */
export function stateOf(p: Progress, question: string): State {
  if (!READY_IDS.includes(question)) return "unwritten";
  if (isRemembered(p, question)) return "remembered";
  return p.marks[question]?.length || LESSONS.some((l) => l.question === question && isDone(p, l)) ? "learned" : "new";
}

/** The two counts of the site. */
export const finished = (p: Progress) => ({ n: doneLessons(p).length, of: LESSONS.length });
export const remembered = (p: Progress) => READY_IDS.filter((q) => isRemembered(p, q)).length;

const upTo = (p: Progress, day: string): Progress => ({ ...p, marks: Object.fromEntries(Object.entries(p.marks).map(([q, list]) => [q, list.filter((m) => m.day <= day)])) });
/** How many questions were remembered after each return day, from the first day to today. Empty before the first return day. */
export function rememberedLine(p: Progress, today = dayKey()) {
  const days = [...new Set(READY_IDS.flatMap((q) => counted(p, q).map((m) => m.day)))].sort();
  const points = days.map((day) => ({ day, n: remembered(upTo(p, day)) }));
  const last = points.at(-1);
  if (!last) return [];
  if (p.started && p.started < points[0]!.day) points.unshift({ day: p.started, n: 0 });
  if (last.day < today) points.push({ day: today, n: last.n });
  return points;
}
