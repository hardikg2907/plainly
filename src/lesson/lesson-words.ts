import type { Word } from "@/content/types";
import { keep } from "@/lib/load";

/** The words that this lesson explains first. Only its end shows them. */
export const loadLessonWords = keep(async (id): Promise<Word[]> => {
  const [{ WORDS }, { FIRST_LESSON }] = await Promise.all([import("@/content/words"), import("@/search/first-lesson.data")]);
  return WORDS.filter((w) => FIRST_LESSON[w.id] === id);
});
