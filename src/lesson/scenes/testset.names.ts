import type { Named } from "@/content/types";

/** The scenes of this lesson, by the file that draws them. */
const SCENES = {
  testset: ["testsetTask", "testsetNotes", "testsetCount", "testsetCase", "testsetWhole", "testsetWhy", "testsetKinds", "testsetShares", "testsetStop", "testsetSecond", "testsetKappa", "testsetLater"],
} as const;
export default SCENES;

declare module "@/content/types" {
  interface Scenes extends Named<typeof SCENES> {}
}
