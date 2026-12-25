import type { Step } from "@/content/types";
import type { Progress } from "@/lib/store";

type Kind = Step["kind"];
/** Works with a full lesson and with a line of LESSON_LIST, so a list page needs no teaching text. */
interface Line { id: string; question: string; minutes: number; steps: readonly (Kind | { kind: Kind })[] }
const kindsOf = (l: Line) => l.steps.map((s) => (typeof s === "string" ? s : s.kind));

/** The number of steps in each part. An idea and its question are one part. The whole picture, the answer and the three cases follow. */
export function partsOf(lesson: Line) {
  const out: number[] = [];
  for (const kind of kindsOf(lesson)) {
    if (kind === "show") out.push(1);
    else out[out.length - 1]! += 1;
  }
  return [...out, 1, 1];
}

/** How far each step is, from 0 to 1, spread over the parts. `finished` counts steps, and a half finished step adds its share. */
export function fillOf(lesson: Line, finished: number) {
  let left = finished;
  return partsOf(lesson).map((steps) => {
    const share = Math.min(1, Math.max(0, left / steps));
    left -= steps;
    return share;
  });
}

export interface Place {
  /** The step on screen, from 1. */
  step: number;
  /** All steps, with the answer and the three cases. */
  of: number;
  part: number;
  parts: number;
  /** Finished steps, with the share of the last one. */
  finished: number;
  minutesLeft: number;
}

/** Where the reader is in a lesson, from what is saved. The lesson screen and the course page count in the same way. */
export function placeIn(lesson: Line, p: Pick<Progress, "lessons" | "drafts">, within = 0): Place {
  const taught = lesson.steps.length, of = taught + 2;
  const at = Math.min(p.lessons[lesson.id]?.step ?? 0, taught + 1);
  const draft = p.drafts[`l-${lesson.question}`];
  const ending = { write: 0, compare: 0.5, cases: 1 + (draft?.picks.length ?? 0) / 3, done: 2 }[draft?.stage ?? "write"];
  const finished = at <= taught ? Math.max(0, at - 1) + (at ? within : 0) : taught + ending;
  // An answered question is still the step on screen, so the number follows the page and not the finished share.
  const step = at <= taught ? Math.max(1, at) : taught + (ending >= 1 ? 2 : 1);
  const parts = partsOf(lesson);
  let part = 0;
  for (let sum = 0; part < parts.length && sum < step; part++) sum += parts[part]!;
  return { step, of, part, parts: parts.length, finished, minutesLeft: Math.ceil(lesson.minutes * (1 - finished / of)) };
}
