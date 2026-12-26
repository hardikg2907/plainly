import type { Named } from "@/content/types";

/** The scenes of this lesson, by the file that draws them. */
const SCENES = {
  rag: ["days", "stack", "find"],
  "rag-deep": ["bare", "count", "marks", "parcel", "places", "room"],
} as const;
export default SCENES;

declare module "@/content/types" {
  interface Scenes extends Named<typeof SCENES> {}
}
