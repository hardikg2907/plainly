import { LESSONS } from "@/content/lessons";
import type { Lesson } from "@/content/types";

const real = LESSONS[0]!;

/** A lesson with a question to put in order. The tests of the player must not depend on which lesson has one. */
export const ORDERED: Lesson = {
  ...real,
  steps: [
    real.steps.find((s) => s.kind === "show")!,
    {
      id: "order-ask", kind: "order",
      ask: "A query comes in. Put the walk through the index in order.",
      items: ["Start at a node on the upper layer", "Take long steps, until no neighbour is closer", "Go down to the same node on the lower layer", "Take short steps towards the query"],
      hint: "First the motorway, and then the small streets.",
      then: ["The long links bring the search near the query."],
    },
    // A step after it, so that a test can go on.
    real.steps.find((s) => s.kind === "choice")!,
  ],
};
