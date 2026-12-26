import type { Named } from "@/content/types";

/** The scenes of this lesson, by the file that draws them. */
const SCENES = {
  chunk: ["topics", "shatter", "large", "stamp"],
  "chunk-deep": ["average", "blur", "dilute", "repeat", "unread"],
} as const;
export default SCENES;

declare module "@/content/types" {
  interface Scenes extends Named<typeof SCENES> {}
}
