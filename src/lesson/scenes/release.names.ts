import type { Named } from "@/content/types";

/** The scenes of this lesson, by the file that draws them. */
const SCENES = {
  release: ["releaseProblem", "releaseRuns", "releaseKinds", "releaseWays", "releaseRead", "releaseWhole"],
  "release-deep": ["releaseWhy", "releaseHand", "releaseRule", "releaseMust", "releaseTrust", "releaseCases", "releaseGrader", "releaseBlame", "releaseFound", "releaseRetry", "releaseAgain"],
} as const;
export default SCENES;

declare module "@/content/types" {
  interface Scenes extends Named<typeof SCENES> {}
}
