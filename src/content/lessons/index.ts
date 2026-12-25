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
export const CHAPTERS: Chapter[] = [
  { id: "search", title: "Finding the right page", text: "See what a model does, build the search behind an assistant, and prove that it works.", ready: true, planned: [] },
  { id: "basics", title: "Talking to a model", text: "Messages, structured output, streaming, retries.", ready: false, planned: [{ title: "Answers that a program can read", question: "json" }] },
  { id: "evals", title: "Judging answers", text: "Read failures, build a grader, and check the grader.", ready: false, planned: [{ title: "Trust in a model that grades", question: "judge" }] },
  { id: "agents", title: "Letting it act", text: "Tools, loops, limits and human approval.", ready: false, planned: [{ title: "Tools that are called again and again", question: "agent" }] },
];
export const lessonOf = (id: string) => LESSONS.find((l) => l.id === id);
