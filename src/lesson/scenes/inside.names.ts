import type { Named } from "@/content/types";

/** The scenes of this lesson, by the file that draws them. */
const SCENES = {
  inside: ["inSame", "inSum", "inBack", "inLayer", "inModel", "inWhole"],
  "inside-deep": ["inOld", "inQkv", "inHand", "inNew", "inOrder", "inPlace", "inHeads", "inSeen", "inLight", "inSplit", "inCost"],
} as const;
export default SCENES;

declare module "@/content/types" {
  interface Scenes extends Named<typeof SCENES> {}
}
