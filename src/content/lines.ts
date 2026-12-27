import { DRILLS, KINDS } from "./drills";
import { isListed, LESSONS } from "./lessons";
import { ideaMinutes } from "./minutes";
import { PROJECTS } from "./projects";
import { QUESTIONS } from "./questions";
import type { Lesson, Question } from "./types";

/**
 * The texts that a list of lessons, questions, drills or projects shows. They grow with the course, so only the views that show them import this file.
 * Each list has the order of its list in outline.ts.
 */
const line = ({ id, chapter, title, line, minutes, question, steps }: Lesson) => ({ id, chapter, title, line, minutes, idea: ideaMinutes({ steps }), question, steps: steps.map((s) => ({ id: s.id, kind: s.kind, ...(s.kind === "build" && s.parts ? { parts: s.parts.length } : {}) })) });
const short = ({ id, text, short, parts }: Question) => ({ id, text, short: short ?? text, parts: parts.map((p) => p.name) });
const listed = (lessonId: string) => LESSONS.some((l) => l.id === lessonId && isListed(l));

export const LESSON_LINES = LESSONS.filter(isListed).map(line);
export const DRILL_LINES = DRILLS.filter((d) => listed(d.lesson)).map(({ id, kind, title, minutes, lesson }) => ({ id, kind, title, minutes, lesson, name: KINDS[kind].name, line: KINDS[kind].text }));
export const PROJECT_LINES = PROJECTS.filter(isListed).map(({ id, chapter, art, title, line, time, must }) => ({ id, chapter, art, title, line, time, must: must.map((_, i) => i) }));
/** `parts` holds the names. */
export const QUESTION_LINES = QUESTIONS.filter((q) => listed(q.id)).map(short);
export const HIDDEN_QUESTIONS = QUESTIONS.filter((q) => !listed(q.id)).map(short);
export const lineOf = (id: string) => LESSON_LINES.find((l) => l.id === id)!;
export const drillLine = (id: string) => DRILL_LINES.find((d) => d.id === id)!;
export const questionOf = (id: string) => (QUESTION_LINES.find((q) => q.id === id) ?? HIDDEN_QUESTIONS.find((q) => q.id === id))!;

export type LessonLine = (typeof LESSON_LINES)[number];
export type DrillLine = (typeof DRILL_LINES)[number];
export type ProjectLine = (typeof PROJECT_LINES)[number];
