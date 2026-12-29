import type { Named } from "@/content/types";

/** The scenes of this lesson, by the file that draws them. */
const SCENES = {
  testset: ["testsetTask", "testsetNotes", "testsetNames", "testsetCount", "testsetCase", "testsetWhole", "testsetWhy", "testsetKinds", "testsetShares", "testsetLine", "testsetLost", "testsetStop", "testsetSecond", "testsetKappa", "testsetChat", "testsetLater"],
} as const;
export default SCENES;

declare module "@/content/types" {
  interface Scenes extends Named<typeof SCENES> {}
}
