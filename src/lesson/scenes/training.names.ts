import type { Named } from "@/content/types";

/** The scenes of this lesson, by the file that draws them. */
const SCENES = {
  training: ["trNoise", "trText", "trLoss", "trStep", "trHeart", "trOver", "trBase", "trWhole"],
  "training-deep": ["trCount", "trShare", "trHand", "trNudge", "trMove", "trLarge", "trLayers", "trSize"],
} as const;
export default SCENES;

declare module "@/content/types" {
  interface Scenes extends Named<typeof SCENES> {}
}
