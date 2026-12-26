import type { Named } from "@/content/types";

/** The scenes of this lesson, by the file that draws them. */
const SCENES = {
  grounded: ["broken", "crowd", "refuse", "proof"],
  "grounded-deep": ["graded", "lay", "named", "sheets", "tally", "cost", "request"],
} as const;
export default SCENES;

declare module "@/content/types" {
  interface Scenes extends Named<typeof SCENES> {}
}
