import type { Named } from "@/content/types";

/** The scenes of this lesson, by the file that draws them. */
const SCENES = {
  prompts: ["promptsGap", "promptsTest", "promptsOpen", "promptsClose", "promptsShots", "promptsMarks", "promptsAttack"],
  "prompts-deep": ["promptsWhy", "promptsTotal", "promptsHand", "promptsReal", "promptsOrder", "promptsShuffled", "promptsMany", "promptsAgain", "promptsHome"],
} as const;
export default SCENES;

declare module "@/content/types" {
  interface Scenes extends Named<typeof SCENES> {}
}
