import { LESSON_IDS } from "../order";
import type { Chapter, Lesson } from "../types";

const files = import.meta.glob<{ lesson?: Lesson }>("./*.ts", { eager: true });
export const LESSONS: Lesson[] = LESSON_IDS.map((id) => {
  const lesson = files[`./${id}.ts`]?.lesson;
  if (!lesson) throw new Error(`Write src/content/lessons/${id}.ts, or take "${id}" out of src/content/order.ts.`);
  return lesson;
});
/** The lessons of a chapter that is not ready stand in planned.ts. */
export const CHAPTERS: Chapter[] = [
  { id: "search", title: "Search and RAG", line: "Find the right page and give it to the model", ready: true },
  { id: "internals", title: "LLM internals", line: "What happens inside a model when it reads, learns and writes", ready: false },
  { id: "basics", title: "LLM APIs and prompting", line: "Write good prompts, and handle a call that fails", ready: false },
  { id: "evals", title: "Evaluation (evals)", line: "Find out if the answers are good, and if they stay good", ready: false },
  { id: "agents", title: "Agents", line: "Let a model use tools, inside safe limits", ready: false },
  { id: "run", title: "LLMs in production", line: "Find mistakes, costs and delays in a real app", ready: false },
  { id: "interview", title: "Building a complete AI system", line: "Design one system, build it, and explain your choices", ready: false },
];
/** A written lesson of a chapter that is not ready opens by its address only, so no list or count has it. */
export const isListed = ({ chapter }: { chapter: string }) => CHAPTERS.some((c) => c.id === chapter && c.ready);
export const lessonOf = (id: string) => LESSONS.find((l) => l.id === id);
