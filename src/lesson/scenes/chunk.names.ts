import type { Named } from "@/content/types";

/** The scenes of this lesson, by the file that draws them. */
const SCENES = {
  chunk: ["topics", "shatter", "large", "stamp", "sizes"],
  "chunk-deep": ["average", "blur", "dilute", "repeat", "splitters", "unread"],
} as const;
export default SCENES;

declare module "@/content/types" {
  interface Scenes extends Named<typeof SCENES> {}
}
