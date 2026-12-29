import type { Named } from "@/content/types";

/** The scenes of this lesson, by the file that draws them. */
const SCENES = {
  checks: ["checksExact", "checksCriteria", "checksCode", "checksOthers", "checksScale", "checksWhole"],
  "checks-deep": ["checksWhy", "checksShared", "checksLimit", "checksPrice", "checksPlanted", "checksPromise", "checksAlarms", "checksRepair", "checksUnread"],
} as const;
export default SCENES;

declare module "@/content/types" {
  interface Scenes extends Named<typeof SCENES> {}
}
