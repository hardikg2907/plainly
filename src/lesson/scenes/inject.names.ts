import type { Named } from "@/content/types";

/** The scenes of this lesson, by the file that draws them. */
const SCENES = {
  inject: ["injectProblem", "injectRow", "injectRule", "injectPower", "injectLimit", "injectSender", "injectOwn", "injectFact"],
  "inject-deep": ["injectWhole", "injectFilter", "injectLearns", "injectWays", "injectReader", "injectTwo"],
} as const;
export default SCENES;

declare module "@/content/types" {
  interface Scenes extends Named<typeof SCENES> {}
}
