import type { Named } from "@/content/types";

/** The scenes of this lesson, by the file that draws them. */
const SCENES = {
  measure: ["examples", "run", "mix", "answers"],
  "measure-deep": ["bounds", "certain", "doubt", "draw", "flips", "sums"],
} as const;
export default SCENES;

declare module "@/content/types" {
  interface Scenes extends Named<typeof SCENES> {}
}
