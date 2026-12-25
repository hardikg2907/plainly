import { LESSONS } from "@/content/lessons";
import { firstLessons } from "./first-lesson";

/** The id of the first lesson that explains each word. */
export const FIRST_LESSON: Record<string, string> = Object.fromEntries([...firstLessons(LESSONS)].map(([word, lesson]) => [word, lesson.id]));
