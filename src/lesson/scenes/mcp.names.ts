import type { Named } from "@/content/types";

/** The scenes of this lesson, by the file that draws them. */
const SCENES = {
  mcp: ["mcpPlug", "mcpRound", "mcpTrust", "mcpWhole"],
  "mcp-deep": ["mcpWhy", "mcpWire", "mcpWhere", "mcpBreaks", "mcpAttacks"],
} as const;
export default SCENES;

declare module "@/content/types" {
  interface Scenes extends Named<typeof SCENES> {}
}
