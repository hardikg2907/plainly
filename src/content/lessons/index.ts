import type { Chapter, Lesson } from "../types";
import { chunk } from "./chunk";
import { embed } from "./embed";
import { grounded } from "./grounded";
import { hybrid } from "./hybrid";
import { measure } from "./measure";
import { model } from "./model";
import { rag } from "./rag";
import { scale } from "./scale";

export const LESSONS: Lesson[] = [model, rag, embed, chunk, hybrid, measure, grounded, scale];
/** The lessons of a chapter that is not ready stand in planned.ts. */
export const CHAPTERS: Chapter[] = [
  { id: "search", title: "Finding the right page", ready: true },
  { id: "basics", title: "Calling a model", ready: false },
  { id: "evals", title: "Judging answers", ready: false },
  { id: "agents", title: "Letting it act", ready: false },
  { id: "run", title: "Running it", ready: false },
  { id: "interview", title: "The interview", ready: false },
];
export const lessonOf = (id: string) => LESSONS.find((l) => l.id === id);
