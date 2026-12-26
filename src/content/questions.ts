import { LESSON_IDS } from "./order";
import type { Question } from "./types";

const files = import.meta.glob<Question>("./questions/*.ts", { eager: true, import: "question" });
/** The interview questions of the written lessons. The planned ones stand in planned.ts. */
export const QUESTIONS: Question[] = LESSON_IDS.map((id) => {
  const question = files[`./questions/${id}.ts`];
  if (!question) throw new Error(`Write src/content/questions/${id}.ts, or take "${id}" out of src/content/order.ts.`);
  return question;
});
export const questionOf = (id: string) => QUESTIONS.find((q) => q.id === id)!;
