import type { Named } from "@/content/types";

/** The scenes of this lesson, by the file that draws them. */
const SCENES = {
  agenttest: ["agenttestFive", "agenttestTasks", "agenttestUsed", "agenttestRight", "agenttestTruth", "agenttestList"],
  "agenttest-deep": ["agenttestHarm", "agenttestGrid", "agenttestWhole", "agenttestWhy", "agenttestHand", "agenttestRepair", "agenttestFake", "agenttestChat", "agenttestGroups"],
} as const;
export default SCENES;

declare module "@/content/types" {
  interface Scenes extends Named<typeof SCENES> {}
}
