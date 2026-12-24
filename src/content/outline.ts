import { CHAPTERS, LESSONS } from "./lessons";
import { DRILLS } from "./drills";
import { PROJECTS } from "./projects";
import { QUESTIONS } from "./questions";

/**
 * Names, times and order without the teaching text. A page that only lists or links the content reads this file.
 * The build turns it into plain data, so such a page does not load every lesson.
 */
export const LESSON_LIST = LESSONS.map(({ id, chapter, title, minutes, question, steps }) => ({ id, chapter, title, minutes, question, steps: steps.length }));
export const DRILL_LIST = DRILLS.map(({ id, kind, title, minutes, lesson }) => ({ id, kind, title, minutes, lesson }));
export const PROJECT_LIST = PROJECTS.map(({ id, title, line, time, size }) => ({ id, title, line, time, size }));
/** `parts` is how many parts a strong answer has. It is 0 while the lesson is not written. */
export const QUESTION_LIST = QUESTIONS.map(({ id, text, topic, parts }) => ({ id, text, topic, parts: parts.length }));
export const CHAPTER_LIST = CHAPTERS.map((c) => ({ ...c }));
export type LessonLine = (typeof LESSON_LIST)[number];
export type DrillLine = (typeof DRILL_LIST)[number];
export type ProjectLine = (typeof PROJECT_LIST)[number];
export type QuestionLine = (typeof QUESTION_LIST)[number];
