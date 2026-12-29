import type { Named } from "@/content/types";

/** The scenes of this lesson, by the file that draws them. */
const SCENES = {
  judge: ["judgeAsk", "judgeKnown", "judgeRates", "judgeTwo", "judgeWhole"],
  "judge-deep": ["judgeWhy", "judgeHand", "judgeReal", "judgeAlone", "judgeBlind", "judgeLive", "judgeRepair", "judgeReason", "judgeWeak", "judgeBias"],
} as const;
export default SCENES;

declare module "@/content/types" {
  interface Scenes extends Named<typeof SCENES> {}
}
