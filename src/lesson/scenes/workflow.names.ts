import type { Named } from "@/content/types";

/** The scenes of this lesson, by the file that draws them. */
const SCENES = {
  workflow: ["workflowProblem", "workflowTwo", "workflowRule", "workflowSteps", "workflowShapes", "workflowTeam", "workflowWhole"],
  "workflow-deep": ["workflowWhy", "workflowHand", "workflowStudy", "workflowSplit", "workflowFrame"],
} as const;
export default SCENES;

declare module "@/content/types" {
  interface Scenes extends Named<typeof SCENES> {}
}
