import { keep } from "@/lib/load";
import type { Question } from "./types";

const files = import.meta.glob<Question>("./questions/*.ts", { import: "question" });
/** One question, so that a page does not load the others. */
export const loadQuestion = keep(async (id) => files[`./questions/${id}.ts`]?.());
