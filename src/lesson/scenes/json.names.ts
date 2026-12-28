import type { Named } from "@/content/types";

/** The scenes of this lesson, by the file that draws them. */
const SCENES = {
  json: ["jsonParse", "jsonWords", "jsonSchema", "jsonWrong", "jsonTold", "jsonChecks", "jsonWhole"],
  "json-deep": ["jsonWhy", "jsonHand", "jsonStates", "jsonSees", "jsonCut", "jsonOrder", "jsonReason", "jsonAgain", "jsonGrow"],
} as const;
export default SCENES;

declare module "@/content/types" {
  interface Scenes extends Named<typeof SCENES> {}
}
