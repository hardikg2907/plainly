import type { Lesson } from "../types";
import { chunk } from "./chunk";
import { embed } from "./embed";
import { hybrid } from "./hybrid";
import { measure } from "./measure";
import { rag } from "./rag";

export const LESSONS: Lesson[] = [rag, embed, chunk, hybrid, measure];
export const CHAPTERS: { id: string; title: string; text: string; ready: boolean }[] = [
  { id: "search", title: "Finding the right page", text: "Build the search behind an assistant, and prove that it works.", ready: true },
  { id: "basics", title: "Talking to a model", text: "Messages, structured output, streaming, retries.", ready: false },
  { id: "evals", title: "Judging answers", text: "Read failures, build a grader, and check the grader.", ready: false },
  { id: "agents", title: "Letting it act", text: "Tools, loops, limits and human approval.", ready: false },
];
export const lessonOf = (id: string) => LESSONS.find((l) => l.id === id);
