import type { Step } from "@/content/types";
import { LAST } from "@/lib/steps";
import type { Progress } from "@/lib/store";

type Kind = Step["kind"];
/** Works with a full lesson and with a line of LESSON_LIST, so a list page needs no teaching text. `idea` is the time up to the place to stop. */
interface Line { id: string; question: string; minutes: number; idea?: number; steps: readonly { id: string; kind: Kind; /** The parts of a build, or their number. */ parts?: number | readonly unknown[] }[] }
type Steps = Pick<Line, "steps">;
/** A saved place needs only the names of the steps. */
type Names = { steps: readonly { id: string }[] };

/** The place of a saved step: 0 is the first screen, 1 to N are the steps, and N + 1 is the ending. A name that the lesson does not have starts it again. */
export const indexOf = (lesson: Names, name = "") => (name === LAST ? lesson.steps.length + 1 : lesson.steps.findIndex((s) => s.id === name) + 1);
export const nameAt = (lesson: Names, index: number) => (index > lesson.steps.length ? LAST : (lesson.steps[index - 1]?.id ?? ""));

/** The place of the good place to stop, from 1, or 0 when the lesson has none. */
export const restAt = (lesson: Steps) => lesson.steps.findIndex((s) => s.kind === "rest") + 1;
/** An idea and a build each begin a part of the bar. */
export const beginsPart = (kind: Kind) => kind === "show" || kind === "build";

export type LessonState = "new" | "started" | "idea" | "finished";
/** "idea" means that the reader is past the good place to stop. */
export function lessonState(lesson: Steps, saved: { step: string; done: string | null } | undefined): LessonState {
  if (saved?.done) return "finished";
  const at = indexOf(lesson, saved?.step), rest = restAt(lesson);
  return rest && at > rest ? "idea" : at ? "started" : "new";
}

/** The number of steps in each part. An idea and its question are one part, and the place to stop belongs to the part before it. The three cases follow. */
export function partsOf(lesson: Steps) {
  const out: number[] = [];
  for (const { kind } of lesson.steps) {
    if (beginsPart(kind) || !out.length) out.push(1);
    else out[out.length - 1]! += 1;
  }
  return [...out, 1];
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

/** To write code takes about as long as six other steps. */
const WEIGHT: Partial<Record<Kind, number>> = { build: 6, rest: 0 };
/** Each half of a lesson has its own time, so that the minutes left agree with the first screen. */
function minutesLeft(lesson: Line, finished: number) {
  const weights = [...lesson.steps.map((s) => WEIGHT[s.kind] ?? 1), 1], split = lesson.idea === undefined ? 0 : restAt(lesson);
  const left = (from: number, to: number) => {
    let all = 0, open = 0;
    for (let i = from; i < to; i++) { all += weights[i]!; open += weights[i]! * (1 - Math.min(1, Math.max(0, finished - i))); }
    return all ? open / all : 0;
  };
  const idea = split ? lesson.idea! : 0;
  return Math.ceil(idea * left(0, split) + (lesson.minutes - idea) * left(split, weights.length));
}

export interface Place {
  state: LessonState;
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
export function placeIn(lesson: Line, p: Pick<Progress, "lessons" | "drafts" | "gaps">, within = 0): Place {
  const taught = lesson.steps.length, parts = partsOf(lesson), saved = p.lessons[lesson.id];
  const at = indexOf(lesson, saved?.step);
  const draft = p.drafts[`l-${lesson.question}`];
  // There is nothing to do at the place to stop, so to be there is to have finished it.
  const now = lesson.steps[at - 1], pieces = typeof now?.parts === "number" ? now.parts : now?.parts?.length;
  const share = at && at === restAt(lesson) ? 1 : now && pieces ? Math.min(1, (p.gaps[lesson.id]?.[now.id]?.right.length ?? 0) / pieces) : within;
  const finished = at <= taught ? Math.max(0, at - 1) + (at ? share : 0) : taught + (draft?.stage === "done" ? 1 : (draft?.picks.length ?? 0) / 3);
  // An answered question is still the step on screen, so the number follows the page and not the finished share.
  const step = Math.max(1, at);
  let part = 0;
  for (let sum = 0; part < parts.length && sum < step; part++) sum += parts[part]!;
  const fill = fillOf(parts, finished);
  return { state: lessonState(lesson, saved), part, parts: parts.length, fill, share: fill.reduce((a, b) => a + b) / fill.length, minutesLeft: minutesLeft(lesson, finished) };
}

/** The place in a finished lesson. */
export function placeAtEnd(lesson: Line): Place {
  const parts = partsOf(lesson).length;
  return { state: "finished", part: parts, parts, fill: Array.from({ length: parts }, () => 1), share: 1, minutesLeft: 0 };
}
