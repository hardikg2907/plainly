import type { Named } from "@/content/types";

/** The scenes of this lesson, by the file that draws them. */
const SCENES = {
  scale: ["skip", "effort", "rights", "fresh"],
  "scale-deep": ["bytes", "repair", "road", "walk"],
} as const;
export default SCENES;

declare module "@/content/types" {
  interface Scenes extends Named<typeof SCENES> {}
}
