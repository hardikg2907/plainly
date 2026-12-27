import type { Named } from "@/content/types";

/** The scenes of this lesson, by the file that draws them. */
const SCENES = {
  call: ["callRequest", "callReply", "callStop", "callReasons", "callHistory", "callBill", "callWhy", "callHand", "callGrows", "callAdded", "callPaged", "callParts", "callNames", "callKey", "callStream"],
} as const;
export default SCENES;

declare module "@/content/types" {
  interface Scenes extends Named<typeof SCENES> {}
}
