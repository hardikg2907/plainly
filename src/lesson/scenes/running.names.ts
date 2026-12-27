import type { Named } from "@/content/types";

/** The scenes of this lesson, by the file that draws them. */
const SCENES = {
  running: ["runningWait", "runningCache", "runningOrder", "runningReuse"],
  "running-deep": ["runningKept", "runningBytes", "runningFit", "runningLimit", "runningSmall", "runningQueue", "runningShared"],
} as const;
export default SCENES;

declare module "@/content/types" {
  interface Scenes extends Named<typeof SCENES> {}
}
