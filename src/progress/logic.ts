import { DRILLS } from "@/content/drills";
import { LESSONS } from "@/content/lessons";
import { PROJECTS } from "@/content/projects";
import { QUESTIONS } from "@/content/questions";
import type { Drill, Lesson, Project } from "@/content/types";
import { addDays, dayKey, parseDay, weekday } from "@/lib/dates";
import { dueNow, type MarkKind, type Progress, readiness } from "@/lib/store";

export const GOAL = 70;
export const ALL_IDS = QUESTIONS.map((q) => q.id);
/** Questions with a written lesson. Only these can be checked and scored. */
export const READY_IDS = QUESTIONS.filter((q) => q.parts.length > 0).map((q) => q.id);
export const HIGHEST = Math.round((100 * READY_IDS.length) / ALL_IDS.length);
/** Monday first. */
export const WEEK = [1, 2, 3, 4, 5, 6, 0];

export const score = (p: Progress) => readiness(p, ALL_IDS);
/** The score if every newest answer, also the ones right after a lesson, is repeated on its due day. */
export const reachable = (p: Progress) => Math.round((100 * READY_IDS.reduce((sum, q) => { const m = p.marks[q]?.at(-1); return sum + (m ? m.got / m.of : 0); }, 0)) / ALL_IDS.length);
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
export const isNew = (p: Progress) => !p.started && !LESSONS.some((l) => isDone(p, l) || isHalf(p, l));
export const anyLessonDone = (p: Progress) => LESSONS.some((l) => isDone(p, l));
/** The first day 0 question without an answer, or -1 when all have one. */
export const day0At = (p: Progress) => ALL_IDS.findIndex((q) => p.day0[q] === undefined);

export type Next =
  | { kind: "welcome" }
  | { kind: "check"; ids: string[] }
  | { kind: "day0"; at: number }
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
  const at = day0At(p);
  if (at > 0 && !half && !anyLessonDone(p)) return { kind: "day0", at };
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

/** The score at the end of each day on which a counted answer was saved. */
export function history(p: Progress) {
  const days = [...new Set(READY_IDS.flatMap((q) => (p.marks[q] ?? []).filter((m) => m.kind !== "lesson").map((m) => m.day)))].sort();
  return days.map((day) => ({ day, score: score(upTo(p, (d) => d <= day)) }));
}
export const gainThisWeek = (p: Progress, today = dayKey()) => score(p) - score(upTo(p, (d) => d < mondayOf(today)));

export interface Said { kind: "day0" | MarkKind; day: string | null; text: string; got: number | null; of: number }

/** Every saved answer to one question, the oldest first. */
export function answersOf(p: Progress, q: string): Said[] {
  const marks: Said[] = [...(p.marks[q] ?? [])].sort((a, b) => a.day.localeCompare(b.day));
  const first = p.day0[q];
  // The lesson starts with the day 0 answer filled in, so an unchanged one would show twice.
  if (first === undefined || (marks[0]?.kind === "start" && marks[0].text.trim() === first.trim())) return marks;
  return [{ kind: "day0", day: null, text: first, got: null, of: 0 }, ...marks];
}
