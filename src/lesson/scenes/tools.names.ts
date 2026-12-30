import type { Named } from "@/content/types";

/** The scenes of this lesson, by the file that draws them. */
const SCENES = {
  tools: ["toolsProblem", "toolsRound", "toolsDefinition", "toolsMissing", "toolsOwner", "toolsResult"],
  "tools-deep": ["toolsList", "toolsMoves", "toolsWhole", "toolsWhy", "toolsHand", "toolsMany", "toolsForm", "toolsStrict", "toolsParallel"],
} as const;
export default SCENES;

declare module "@/content/types" {
  interface Scenes extends Named<typeof SCENES> {}
}
