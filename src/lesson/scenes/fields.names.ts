import type { Named } from "@/content/types";

/** The scenes of this lesson, by the file that draws them. */
const SCENES = {
  fields: ["fieldsTask", "fieldsSums", "fieldsTwo", "fieldsSilent", "fieldsSample", "fieldsWhole", "fieldsWhy", "fieldsForm", "fieldsGroups", "fieldsPage", "fieldsScore", "fieldsAgain", "fieldsCost", "fieldsPeople"],
} as const;
export default SCENES;

declare module "@/content/types" {
  interface Scenes extends Named<typeof SCENES> {}
}
