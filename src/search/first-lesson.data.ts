import { isListed, LESSONS } from "@/content/lessons";
import { firstLessons } from "./first-lesson";

// A word belongs to a lesson that the reader can find, when one explains it.
const inOrder = [...LESSONS.filter(isListed), ...LESSONS.filter((l) => !isListed(l))];
/** The id of the first lesson that explains each word. */
export const FIRST_LESSON: Record<string, string> = Object.fromEntries([...firstLessons(inOrder)].map(([word, lesson]) => [word, lesson.id]));
