import { DRILLS } from "./drills";
import { CHAPTERS, isListed, LESSONS } from "./lessons";
import { PLANNED } from "./planned";
import { PROJECTS } from "./projects";

/**
 * What the frame of every page needs: order, names, times and saved places. So it holds as little as it can, and lines.ts has the texts of lists.
 * The build turns it into plain data, so no page loads every lesson for it.
 */
const base = ({ id, chapter, title, minutes, question, steps }: (typeof LESSONS)[number]) => ({ id, chapter, title, minutes, question, steps: steps.map((s) => ({ id: s.id })) });

export const LESSON_LIST = LESSONS.filter(isListed).map(base);
export const HIDDEN_LESSONS = LESSONS.filter((l) => !isListed(l)).map(base);
const drills = (listed: boolean) => DRILLS.filter((d) => LESSONS.some((l) => l.id === d.lesson && isListed(l) === listed)).map(({ id, kind, lesson }) => ({ id, kind, lesson }));
export const DRILL_LIST = drills(true);
export const HIDDEN_DRILLS = drills(false);
/** `must` holds the place of each must-have, without its text. */
export const PROJECT_LIST = PROJECTS.filter(isListed).map(({ id, chapter, must }) => ({ id, chapter, must: must.map((_, i) => i) }));
export const CHAPTER_LIST = CHAPTERS.map((c) => ({ ...c }));
export const PLANNED_QUESTIONS = Object.values(PLANNED).reduce((n, c) => n + c.lessons.length, 0);
export const lessonLine = (id: string) => LESSON_LIST.find((l) => l.id === id) ?? HIDDEN_LESSONS.find((l) => l.id === id);
export const isHidden = (id: string) => HIDDEN_LESSONS.some((l) => l.id === id);

export type LessonBase = (typeof LESSON_LIST)[number];
export type DrillBase = (typeof DRILL_LIST)[number];
export type ProjectBase = (typeof PROJECT_LIST)[number];
