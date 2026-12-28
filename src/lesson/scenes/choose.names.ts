import type { Named } from "@/content/types";

/** The scenes of this lesson, by the file that draws them. */
const SCENES = {
  choose: ["chooseList", "chooseDiffer", "chooseConditions", "chooseSame", "chooseEnough", "chooseVersion", "chooseWhole"],
  "choose-deep": ["chooseWhy", "chooseHand", "chooseSlow", "chooseLimit", "chooseTogether", "chooseCascade", "chooseNone"],
} as const;
export default SCENES;

declare module "@/content/types" {
  interface Scenes extends Named<typeof SCENES> {}
}
