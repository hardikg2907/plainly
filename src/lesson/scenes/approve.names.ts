import type { Named } from "@/content/types";

/** The scenes of this lesson, by the file that draws them. */
const SCENES = {
  approve: ["approveDouble", "approveLimits", "approveFirst"],
  "approve-deep": ["approveWhose", "approveWho", "approveRequest", "approveWhole", "approveHand", "approveAfter", "approveEvery", "approveFatigue", "approveLibrary", "approveRights", "approveSandbox"],
} as const;
export default SCENES;

declare module "@/content/types" {
  interface Scenes extends Named<typeof SCENES> {}
}
