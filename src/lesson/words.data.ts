import { LESSONS } from "@/content/lessons";
import { firstLessons } from "@/search/first-lesson";

const first = [...firstLessons(LESSONS)];
/** The words that each lesson is the first to explain. */
export const WORDS_OF: Record<string, string[]> = Object.fromEntries(LESSONS.map((l) => [l.id, first.filter(([, x]) => x === l).map(([word]) => word)]));
