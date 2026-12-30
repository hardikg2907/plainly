import type { Named } from "@/content/types";

/** The scenes of this lesson, by the file that draws them. */
const SCENES = {
  agent: ["agentProblem", "agentLoop", "agentRuns", "agentStuck", "agentResult", "agentText", "agentRepeat", "agentEnds", "agentWhole"],
  "agent-deep": ["agentWhy", "agentHand", "agentBudget", "agentThink", "agentInside"],
} as const;
export default SCENES;

declare module "@/content/types" {
  interface Scenes extends Named<typeof SCENES> {}
}
