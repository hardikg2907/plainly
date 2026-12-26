import type { Named } from "@/content/types";

/** The scenes of this lesson, by the file that draws them. */
const SCENES = {
  model: ["grow", "pile", "facts", "memory"],
  "model-deep": ["cut", "exam", "rare", "scores", "sharpen", "softmax", "strip", "sure", "why"],
} as const;
export default SCENES;

declare module "@/content/types" {
  interface Scenes extends Named<typeof SCENES> {}
}
