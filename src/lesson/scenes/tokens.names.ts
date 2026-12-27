import type { Named } from "@/content/types";

/** The scenes of this lesson, by the file that draws them. */
const SCENES = {
  tokens: ["tknums", "tkbetween", "tkmerge", "tkencode"],
  "tokens-deep": ["tkwhy", "tkhand", "tkbytes", "tkhindi", "tkapp", "tkchat", "tktyped"],
} as const;
export default SCENES;

declare module "@/content/types" {
  interface Scenes extends Named<typeof SCENES> {}
}
