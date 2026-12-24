import { CHAPTER_LIST as CHAPTERS, DRILL_LIST as DRILLS, LESSON_LIST as LESSONS, PROJECT_LIST as PROJECTS, QUESTION_LIST as QUESTIONS } from "@/content/outline";
import type { DrillLine as Drill, LessonLine as Lesson, ProjectLine as Project } from "@/content/outline";
import { addDays, dayKey, parseDay, weekday } from "@/lib/dates";
import { dueNow, isStrong, lastCold, type Mark, type Progress, readiness } from "@/lib/store";

export const GOAL = 70;
export const ALL_IDS = QUESTIONS.map((q) => q.id);
/** Questions with a written lesson. Only these can be checked and scored. */
export const READY_IDS = QUESTIONS.filter((q) => q.parts.length > 0).map((q) => q.id);
export const HIGHEST = Math.round((100 * READY_IDS.length) / ALL_IDS.length);
/** What one question is worth, to one decimal. */
export const WORTH = Math.round(1000 / ALL_IDS.length) / 10;
export const WRITTEN_CHAPTERS = CHAPTERS.filter((c) => c.ready).length;
/** Monday first. */
export const WEEK = [1, 2, 3, 4, 5, 6, 0];

export const score = (p: Progress) => readiness(p, ALL_IDS);
/** The score if the newest answer to each of these questions is given again on its return day. */
export const reachWith = (p: Progress, questions: string[]) => Math.round((100 * ALL_IDS.reduce((sum, q) => {
  const m = questions.includes(q) ? p.marks[q]?.at(-1) : lastCold(p, q);
  return sum + (m ? m.got / m.of : 0);
}, 0)) / ALL_IDS.length);
export const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const longDay = (k: string) => parseDay(k).toLocaleDateString("en-GB", { day: "numeric", month: "long" });

const byDay = (p: Progress) => READY_IDS.filter((q) => p.due[q]).sort((a, b) => p.due[a]!.day.localeCompare(p.due[b]!.day));
/** Imported data can name a question that this site does not have, so unknown ids are dropped. */
export const dueIds = (p: Progress, today = dayKey()) => { const due = dueNow(p, today); return byDay(p).filter((q) => due.includes(q)); };
/** Questions that come back later, the soonest first. */
export const waitingIds = (p: Progress, today = dayKey()) => byDay(p).filter((q) => p.due[q]!.day > today);

const isDone = (p: Progress, l: Lesson) => Boolean(p.lessons[l.id]?.done);
export const isHalf = (p: Progress, l: Lesson) => !isDone(p, l) && (p.lessons[l.id]?.step ?? 0) > 0;
const lessonsLeft = (p: Progress) => { const left = LESSONS.filter((l) => !isDone(p, l)); return [...left.filter((l) => isHalf(p, l)), ...left.filter((l) => !isHalf(p, l))]; };
const drillsLeft = (p: Progress) => DRILLS.filter((d) => !p.drills[d.id]);
const projectsLeft = (p: Progress) => PROJECTS.filter((x) => !x.must.every((_, i) => p.projects[x.id]?.includes(i)));
export const isNew = (p: Progress) => !p.activeDays.length && !LESSONS.some((l) => isDone(p, l) || isHalf(p, l));
export const doneLessons = (p: Progress) => LESSONS.filter((l) => isDone(p, l));

export type Next =
  | { kind: "welcome" }
  | { kind: "check"; ids: string[] }
  | { kind: "lesson"; lesson: Lesson; half: boolean }
  | { kind: "drill"; drill: Drill }
  | { kind: "project"; project: Project }
  | { kind: "wait"; day: string | null };

/** The one thing to do now. Something that is due comes first, then something that is half finished. */
export function nextStep(p: Progress, today = dayKey()): Next {
  if (isNew(p)) return { kind: "welcome" };
  const ids = dueIds(p, today);
  if (ids.length) return { kind: "check", ids };
  const lesson = lessonsLeft(p)[0];
  const half = lesson ? isHalf(p, lesson) : false;
  if (lesson) return { kind: "lesson", lesson, half };
  const drill = drillsLeft(p)[0];
  if (drill) return { kind: "drill", drill };
  const project = projectsLeft(p)[0];
  if (project) return { kind: "project", project };
  const soon = waitingIds(p, today)[0];
  return { kind: "wait", day: soon ? p.due[soon]!.day : null };
}

export const mondayOf = (day: string) => addDays(day, -((weekday(day) + 6) % 7));

export interface PlanDay { day: string; state: "done" | "planned" | "missed" | "free"; items: string[] }

const doneOn = (p: Progress, day: string) => {
  const checks = READY_IDS.reduce((n, q) => n + (p.marks[q] ?? []).filter((m) => m.kind === "cold" && m.day === day).length, 0);
  return [
    ...(checks ? [`${count(checks, "question")} answered`] : []),
    ...LESSONS.filter((l) => p.lessons[l.id]?.done === day).map((l) => l.title),
    ...DRILLS.filter((d) => p.drills[d.id] === day).map((d) => d.title),
  ];
};

/** Monday to Sunday: what happened on past days, and what each planned day will hold. */
export function weekPlan(p: Progress, today = dayKey()): PlanDay[] {
  const lessons = lessonsLeft(p).map((l) => l.title);
  const extra = [...drillsLeft(p), ...projectsLeft(p)].map((x) => x.title);
  const back = byDay(p);
  return WEEK.map((_, i) => {
    const day = addDays(mondayOf(today), i);
    const planned = p.planDays.includes(weekday(day));
    if (p.activeDays.includes(day) && day <= today) return { day, state: "done", items: doneOn(p, day) };
    if (day < today) return { day, state: planned && p.started && p.started <= day ? "missed" : "free", items: [] };
    if (!planned) return { day, state: "free", items: [] };
    const due = back.filter((q) => p.due[q]!.day <= day);
    back.splice(0, due.length);
    const study = lessons.shift() ?? (due.length ? undefined : extra.shift());
    return { day, state: "planned", items: [...(due.length ? [`${count(due.length, "question comes", "questions come")} back`] : []), ...(study ? [study] : [])] };
  });
}

const upTo = (p: Progress, ok: (day: string) => boolean): Progress => ({ ...p, marks: Object.fromEntries(Object.entries(p.marks).map(([q, list]) => [q, list.filter((m) => ok(m.day))])) });

/** The score on each day that changed it, from 0 on the first day to today, so the last step stays visible. */
export function history(p: Progress, today = dayKey()) {
  const days = [...new Set(READY_IDS.flatMap((q) => (p.marks[q] ?? []).filter((m) => m.kind === "cold").map((m) => m.day)))].sort();
  const points = days.map((day) => ({ day, score: score(upTo(p, (d) => d <= day)) }));
  const last = points.at(-1);
  if (!last) return [];
  if (p.started && p.started < points[0]!.day) points.unshift({ day: p.started, score: 0 });
  if (last.day < today) points.push({ day: today, score: last.score });
  return points;
}
export const gainThisWeek = (p: Progress, today = dayKey()) => score(p) - score(upTo(p, (d) => d < mondayOf(today)));

/** Every saved answer to one question, the oldest first. The first one was given right after the lesson. */
export const answersOf = (p: Progress, q: string): Mark[] => [...(p.marks[q] ?? [])].sort((a, b) => a.day.localeCompare(b.day));

export type State = "unwritten" | "new" | "learned" | "remembered";
export const STATE_NAMES: Record<State, string> = { unwritten: "Lesson not written yet", new: "Not learned yet", learned: "Learned", remembered: "Remembered" };

/** Remembered means that the newest answer on a return day was strong. */
export function stateOf(p: Progress, question: string): State {
  if (!READY_IDS.includes(question)) return "unwritten";
  const cold = lastCold(p, question);
  if (cold && isStrong(cold.got, cold.of)) return "remembered";
  return p.marks[question]?.length || LESSONS.some((l) => l.question === question && isDone(p, l)) ? "learned" : "new";
}

export type Raise =
  | { kind: "due"; ids: string[] }
  | { kind: "wait"; day: string; ids: string[] }
  | { kind: "lesson"; lesson: Lesson; half: boolean }
  | { kind: "none" };

/** The next thing that can raise the score. */
export function nextRaise(p: Progress, today = dayKey()): Raise {
  const due = dueIds(p, today);
  if (due.length) return { kind: "due", ids: due };
  const waiting = waitingIds(p, today);
  if (waiting[0]) {
    const day = p.due[waiting[0]]!.day;
    return { kind: "wait", day, ids: waiting.filter((q) => p.due[q]!.day === day) };
  }
  const lesson = lessonsLeft(p)[0];
  return lesson ? { kind: "lesson", lesson, half: isHalf(p, lesson) } : { kind: "none" };
}

/** How many questions of one chapter the reader has learned. */
export function chapterCount(p: Progress, chapter: string) {
  const lessons = LESSONS.filter((l) => l.chapter === chapter);
  return { done: lessons.filter((l) => isDone(p, l)).length, of: lessons.length };
}
