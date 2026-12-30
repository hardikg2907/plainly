import type { Named } from "@/content/types";

/** The scenes of this lesson, by the file that draws them. */
const SCENES = {
  agentic: ["agenticProblem", "agenticSearch", "agenticSort", "agenticEarly", "agenticCheck", "agenticBack", "agenticWhole"],
  "agentic-deep": ["agenticWhy", "agenticHand", "agenticPrompt", "agenticLate", "agenticBlind"],
} as const;
export default SCENES;

declare module "@/content/types" {
  interface Scenes extends Named<typeof SCENES> {}
}
