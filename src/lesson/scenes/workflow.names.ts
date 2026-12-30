import type { Named } from "@/content/types";

/** The scenes of this lesson, by the file that draws them. */
const SCENES = {
  workflow: ["workflowProblem", "workflowTwo", "workflowRule", "workflowSteps"],
  "workflow-deep": ["workflowShapes", "workflowTeam", "workflowWhole", "workflowWhy", "workflowHand", "workflowStudy", "workflowSplit", "workflowFrame"],
} as const;
export default SCENES;

declare module "@/content/types" {
  interface Scenes extends Named<typeof SCENES> {}
}
