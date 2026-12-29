import type { Named } from "@/content/types";

/** The scenes of this lesson, by the file that draws them. */
const SCENES = {
  abtest: ["abWeeks", "abSplit", "abNumber", "abLuck", "abWhole"],
  "abtest-deep": ["abWhy", "abHash", "abRange", "abSize", "abFew", "abPeek", "abDaily", "abGuards", "abCircle"],
} as const;
export default SCENES;

declare module "@/content/types" {
  interface Scenes extends Named<typeof SCENES> {}
}
