import type { Named } from "@/content/types";

/** The scenes of this lesson, by the file that draws them. */
const SCENES = {
  live: ["liveWatch", "liveMoved", "liveSample", "liveUsers", "liveWhole", "liveWhy", "liveTraps", "liveLine", "liveMany", "liveNaive", "liveFall", "liveBreaks", "liveJudge", "liveGroup", "liveTwo", "liveClicks", "liveKeep"],
} as const;
export default SCENES;

declare module "@/content/types" {
  interface Scenes extends Named<typeof SCENES> {}
}
