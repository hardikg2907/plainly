import type { Named } from "@/content/types";

/** The scenes of this lesson, by the file that draws them. */
const SCENES = {
  docs: ["folder", "signs", "tablerow", "scanned", "look"],
  "docs-deep": ["changes", "found", "repeats", "rownames", "silent", "spoil"],
} as const;
export default SCENES;

declare module "@/content/types" {
  interface Scenes extends Named<typeof SCENES> {}
}
