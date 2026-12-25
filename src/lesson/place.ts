import type { Step } from "@/content/types";
import { LAST } from "@/lib/old-steps";
import type { Progress } from "@/lib/store";

type Kind = Step["kind"];
/** Works with a full lesson and with a line of LESSON_LIST, so a list page needs no teaching text. */
interface Line { id: string; question: string; minutes: number; steps: readonly { id: string; kind: Kind }[] }

/** The place of a saved step: 0 is the first screen, 1 to N are the steps, and N + 1 is the last question. A name that the lesson does not have starts it again. */
export const indexOf = (lesson: Pick<Line, "steps">, name = "") => (name === LAST ? lesson.steps.length + 1 : lesson.steps.findIndex((s) => s.id === name) + 1);
export const nameAt = (lesson: Pick<Line, "steps">, index: number) => (index > lesson.steps.length ? LAST : (lesson.steps[index - 1]?.id ?? ""));

/** The number of steps in each part. An idea and its question are one part. The whole picture, the answer and the three cases follow. */
export function partsOf(lesson: Line) {
  const out: number[] = [];
  for (const { kind } of lesson.steps) {
    if (kind === "show") out.push(1);
    else out[out.length - 1]! += 1;
  }
  return [...out, 1, 1];
}

/** How full each part is, from 0 to 1. `finished` counts steps, and a half finished step adds its share. */
function fillOf(parts: number[], finished: number) {
  let left = finished;
  return parts.map((steps) => {
    const share = Math.min(1, Math.max(0, left / steps));
    left -= steps;
    return share;
  });
}

export interface Place {
  /** The part on screen, from 1. */
  part: number;
  parts: number;
  /** How full each part is. */
  fill: number[];
  /** How full the whole bar is, from 0 to 1. */
  share: number;
  minutesLeft: number;
}

/** Where the reader is in a lesson, from what is saved. The lesson screen and the course page both show this. `within` is the finished share of the step on screen. */
export function placeIn(lesson: Line, p: Pick<Progress, "lessons" | "drafts">, within = 0): Place {
  const taught = lesson.steps.length, parts = partsOf(lesson);
  const at = indexOf(lesson, p.lessons[lesson.id]?.step);
  const draft = p.drafts[`l-${lesson.question}`];
  const ending = { write: 0, compare: 0.5, cases: 1 + (draft?.picks.length ?? 0) / 3, done: 2 }[draft?.stage ?? "write"];
  const finished = at <= taught ? Math.max(0, at - 1) + (at ? within : 0) : taught + ending;
  // An answered question is still the step on screen, so the number follows the page and not the finished share.
  const step = at <= taught ? Math.max(1, at) : taught + (ending >= 1 ? 2 : 1);
  let part = 0;
  for (let sum = 0; part < parts.length && sum < step; part++) sum += parts[part]!;
  const fill = fillOf(parts, finished);
  return { part, parts: parts.length, fill, share: fill.reduce((a, b) => a + b) / fill.length, minutesLeft: Math.ceil(lesson.minutes * (1 - finished / (taught + 2))) };
}

/** The place in a finished lesson. */
export function placeAtEnd(lesson: Line): Place {
  const parts = partsOf(lesson).length;
  return { part: parts, parts, fill: Array.from({ length: parts }, () => 1), share: 1, minutesLeft: 0 };
}
