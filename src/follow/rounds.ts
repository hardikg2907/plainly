import { LESSON_IDS } from "@/content/order";
import type { Round } from "@/content/types";
import { keep } from "@/lib/load";

const files = import.meta.glob<Round>(["../content/follow/*.ts", "!**/*.test.ts"], { import: "round" });
/** The key is the id of the lesson. A lesson has a round when content/follow has a file with its name. */
export const ROUNDS: Record<string, () => Promise<Round>> = Object.fromEntries(LESSON_IDS.flatMap((id) => {
  const load = files[`../content/follow/${id}.ts`];
  return load ? [[id, load]] : [];
}));

export const loadRound = keep((id) => ROUNDS[id]!());
