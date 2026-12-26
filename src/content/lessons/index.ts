import type { Chapter, Lesson } from "../types";
import { chat } from "./chat";
import { chunk } from "./chunk";
import { docs } from "./docs";
import { embed } from "./embed";
import { grounded } from "./grounded";
import { hybrid } from "./hybrid";
import { measure } from "./measure";
import { model } from "./model";
import { rag } from "./rag";
import { scale } from "./scale";

export const LESSONS: Lesson[] = [model, rag, embed, docs, chunk, hybrid, measure, grounded, chat, scale];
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
export const lessonOf = (id: string) => LESSONS.find((l) => l.id === id);
