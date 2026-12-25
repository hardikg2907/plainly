/** Saved progress names the last question like this, because it stands after the steps. */
export const LAST = "end";

/**
 * Lessons once saved the number of a step. Each of them had four ideas with a question, and then the whole picture.
 * An old number opens the start of the idea where the reader was. Here are the steps where these five parts start now.
 */
const PARTS: Record<string, string[]> = {
  model: ["next", "luck", "true", "sees", "whole"],
  rag: ["wrong", "page", "all", "find", "whole"],
  embed: ["words", "map", "closest", "models", "whole"],
  chunk: ["topics", "small", "large", "headings", "whole"],
  hybrid: ["alike", "exact", "join", "price", "whole"],
  measure: ["ask", "count", "total", "answers", "whole"],
  grounded: ["places", "use", "refuse", "proof", "whole"],
  scale: ["skip", "miss", "rights", "copy", "whole"],
};
/** Names of steps that a lesson no longer has, and where their reader goes on. The key is the lesson and the old name. */
const MOVED: Record<string, string> = {};

/** The name of a saved step, from a name or from an old number. Empty is the first screen. */
export function stepName(lesson: string, step: unknown): string {
  if (typeof step === "string") return /^[a-z0-9-]{0,40}$/.test(step) ? (MOVED[`${lesson}/${step}`] ?? step) : "";
  const parts = Object.hasOwn(PARTS, lesson) ? PARTS[lesson]! : [];
  if (typeof step !== "number" || !Number.isInteger(step) || step < 1 || !parts.length) return "";
  return step > 2 * parts.length - 1 ? LAST : parts[Math.ceil(step / 2) - 1]!;
}
