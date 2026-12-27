import type { Named } from "@/content/types";

/** The scenes of this lesson, by the file that draws them. */
const SCENES = {
  post: ["poBase", "poTurns", "poTest", "poSft", "poPrefer", "poReward", "poCheck", "poSums", "poWhole"],
  "post-deep": ["poWhy", "poCounts", "poScore", "poTry", "poHack", "poWrong", "poAgree", "poTemplate", "poChanges"],
} as const;
export default SCENES;

declare module "@/content/types" {
  interface Scenes extends Named<typeof SCENES> {}
}
