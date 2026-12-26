import type { Named } from "@/content/types";

/** The scenes of this lesson, by the file that draws them. */
const SCENES = {
  hybrid: ["lists", "code", "join", "price", "rerank"],
  "hybrid-deep": ["byhand", "counted", "typed", "weigh"],
} as const;
export default SCENES;

declare module "@/content/types" {
  interface Scenes extends Named<typeof SCENES> {}
}
