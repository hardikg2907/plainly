import type { Named } from "@/content/types";

/** The scenes of this lesson, by the file that draws them. */
const SCENES = {
  tune: ["tunePrompt", "tuneData", "tuneLora", "tuneCost", "tuneForget", "tuneWhole"],
  "tune-deep": ["tuneWhy", "tuneHand", "tuneMany", "tuneSafety", "tuneLong", "tuneReal"],
} as const;
export default SCENES;

declare module "@/content/types" {
  interface Scenes extends Named<typeof SCENES> {}
}
