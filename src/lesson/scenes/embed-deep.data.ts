import vectors from "../../../public/data/vectors.json";
import opposites from "../../data/opposites.json";
import { data, rank } from "@/lib/search";
import { length } from "./embed-deep.math";

// Only plain values: the build keeps them and leaves the large files that they come from.
export const ASKED = data.questions[0]!.question;
export const ASKED_NEXT = data.questions[1]!.question;
export const PAGE_COUNT = data.pages.length;
export const SAVED = ["Lost deliveries", "Refund policy", "Cancel an order"].map((name) => ({ name, numbers: (vectors.pages as Record<string, number[]>)[name]!.slice(0, 3) }));
export const ASKED_NUMBERS = (vectors.questions as Record<string, number[]>)[ASKED]!.slice(0, 3);

const lamp = opposites.sets.find((s) => s.text.startsWith("The lamp"))!;
export const LAMP = { text: lamp.text, opposite: lamp.opposite, same: lamp.same, toOpposite: lamp.toOpposite, toSame: lamp.toSame };
/** The sentences where the opposite wins by the most come first. */
export const ROWS = opposites.sets
  .map((s) => ({ lamp: s === lamp, opposite: s.toOpposite, same: s.toSame }))
  .sort((a, b) => b.opposite - b.same - (a.opposite - a.same));
export const FOUND = (() => {
  const at = data.questions.findIndex((q) => q.question.startsWith("I opened the earbuds"));
  // The same score as in the picture where the reader chooses a question.
  return { question: data.questions[at]!.question, name: "Refund policy", score: rank("meaning", at, "page")[0]!.score };
})();
/** How long two real vectors of the model are. */
export const LENGTHS = {
  query: length((vectors.questions as Record<string, number[]>)[ASKED]!),
  page: length((vectors.pages as Record<string, number[]>)["Lost deliveries"]!),
};
