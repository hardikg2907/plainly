import type { Named } from "@/content/types";

/** The scenes of this lesson, by the file that draws them. */
const SCENES = {
  context: ["contextProblem", "contextClear", "contextCalls", "contextAgain"],
  "context-deep": ["contextSummary", "contextWish", "contextAddress", "contextWords", "contextDone", "contextWhole", "contextWhy", "contextHand", "contextCache", "contextFields", "contextOwn", "contextDemand"],
} as const;
export default SCENES;

declare module "@/content/types" {
  interface Scenes extends Named<typeof SCENES> {}
}
