import type { Named } from "@/content/types";

/** The scenes of this lesson, by the file that draws them. */
const SCENES = {
  embed: ["words", "numbers", "pairs", "space", "models"],
  "embed-deep": ["together", "once", "arrows", "learn", "opposite"],
} as const;
export default SCENES;

declare module "@/content/types" {
  interface Scenes extends Named<typeof SCENES> {}
}
