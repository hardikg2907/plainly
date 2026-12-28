import type { Named } from "@/content/types";

/** The scenes of this lesson, by the file that draws them. */
const SCENES = {
  fail: ["failKinds", "failHerd", "failJitter", "failTwice", "failLadder", "failWhy", "failDeadline", "failLimit", "failSeconds", "failBroken", "failUntested"],
} as const;
export default SCENES;

declare module "@/content/types" {
  interface Scenes extends Named<typeof SCENES> {}
}
