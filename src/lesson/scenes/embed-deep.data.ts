import vectors from "../../../public/data/vectors.json";
import opposites from "../../data/opposites.json";
import { data } from "@/lib/search";
import { cosine } from "./embed-deep.math";

// Only plain values: the build keeps them and leaves the large files that they come from.
export const ASKED = data.questions[0]!.question;
export const ASKED_NEXT = data.questions[1]!.question;
export const PAGE_COUNT = data.pages.length;
export const SAVED = ["Lost deliveries", "Refund policy", "Cancel an order"].map((name) => ({ name, numbers: (vectors.pages as Record<string, number[]>)[name]!.slice(0, 3) }));
export const ASKED_NUMBERS = (vectors.questions as Record<string, number[]>)[ASKED]!.slice(0, 3);

const lamp = opposites.sets.find((s) => s.text.startsWith("The lamp"))!;
export const LAMP = { text: lamp.text, opposite: lamp.opposite };
/** The sentences where the opposite wins by the most come first. */
export const ROWS = opposites.sets
  .map((s) => ({ lamp: s === lamp, opposite: s.toOpposite, same: s.toSame }))
  .sort((a, b) => b.opposite - b.same - (a.opposite - a.same));
export const FOUND = (() => {
  const question = data.questions.find((q) => q.question.startsWith("I opened the earbuds"))!.question;
  const name = "Refund policy";
  return { question, name, score: cosine((vectors.questions as Record<string, number[]>)[question]!, (vectors.pages as Record<string, number[]>)[name]!) };
})();
