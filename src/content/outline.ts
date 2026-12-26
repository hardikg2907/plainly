import { DRILLS, KINDS } from "./drills";
import { CHAPTERS, isListed, LESSONS } from "./lessons";
import { ideaMinutes } from "./minutes";
import { PLANNED } from "./planned";
import { PROJECTS } from "./projects";
import { QUESTIONS } from "./questions";
import type { Lesson, Question } from "./types";

/**
 * Names, times and order without the teaching text. A page that only lists or links the content reads this file.
 * The build turns it into plain data, so such a page does not load every lesson.
 */
const line = ({ id, chapter, title, line, minutes, question, steps }: Lesson) => ({ id, chapter, title, line, minutes, idea: ideaMinutes({ steps }), question, steps: steps.map((s) => ({ id: s.id, kind: s.kind, ...(s.kind === "build" && s.parts ? { parts: s.parts.length } : {}) })) });
const short = ({ id, text, short, parts }: Question) => ({ id, text, short: short ?? text, parts: parts.map((p) => p.name) });
const listed = (lessonId: string) => LESSONS.some((l) => l.id === lessonId && isListed(l));

export const LESSON_LIST = LESSONS.filter(isListed).map(line);
export const HIDDEN_LESSONS = LESSONS.filter((l) => !isListed(l)).map(line);
export const DRILL_LIST = DRILLS.filter((d) => listed(d.lesson)).map(({ id, kind, title, minutes, lesson }) => ({ id, kind, title, minutes, lesson, name: KINDS[kind].name, line: KINDS[kind].text }));
/** `must` holds the place of each must-have, without its text. The take-homes build on the first chapter. */
export const PROJECT_LIST = PROJECTS.map(({ id, title, line, time, must }) => ({ id, chapter: LESSONS[0]!.chapter, title, line, time, must: must.map((_, i) => i) }));
/** `parts` holds the names. */
export const QUESTION_LIST = QUESTIONS.filter((q) => listed(q.id)).map(short);
export const HIDDEN_QUESTIONS = QUESTIONS.filter((q) => !listed(q.id)).map(short);
export const CHAPTER_LIST = CHAPTERS.map((c) => ({ ...c }));
export const PLANNED_QUESTIONS = Object.values(PLANNED).reduce((n, c) => n + c.lessons.length, 0);
export const questionOf = (id: string) => (QUESTION_LIST.find((q) => q.id === id) ?? HIDDEN_QUESTIONS.find((q) => q.id === id))!;
export const lessonLine = (id: string) => LESSON_LIST.find((l) => l.id === id) ?? HIDDEN_LESSONS.find((l) => l.id === id);
export const isHidden = (id: string) => HIDDEN_LESSONS.some((l) => l.id === id);

export type LessonLine = (typeof LESSON_LIST)[number];
export type DrillLine = (typeof DRILL_LIST)[number];
export type ProjectLine = (typeof PROJECT_LIST)[number];
