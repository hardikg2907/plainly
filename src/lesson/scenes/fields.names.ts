import type { Named } from "@/content/types";

/** The scenes of this lesson, by the file that draws them. */
const SCENES = {
  fields: ["fieldsTask", "fieldsSums", "fieldsNosum", "fieldsOwn", "fieldsMissing", "fieldsSample", "fieldsWhole"],
  "fields-deep": ["fieldsWhy", "fieldsForm", "fieldsGroups", "fieldsFilled", "fieldsPage", "fieldsSecond", "fieldsScore", "fieldsCost", "fieldsPeople"],
} as const;
export default SCENES;

declare module "@/content/types" {
  interface Scenes extends Named<typeof SCENES> {}
}
