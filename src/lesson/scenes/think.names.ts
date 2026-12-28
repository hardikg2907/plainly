import type { Named } from "@/content/types";

/** The scenes of this lesson, by the file that draws them. */
const SCENES = {
  think: ["thinkSum", "thinkPass", "thinkModel", "thinkKinds", "thinkFour", "thinkChecks", "thinkEffort", "thinkWhy", "thinkHand", "thinkLimit", "thinkEmpty", "thinkShown", "thinkVote", "thinkRequest"],
} as const;
export default SCENES;

declare module "@/content/types" {
  interface Scenes extends Named<typeof SCENES> {}
}
