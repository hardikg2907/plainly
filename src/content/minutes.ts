import { plain } from "../lib/markup";
import type { Lesson, Step } from "./types";

const words = (texts: string[]) => texts.reduce((n, t) => n + plain(t).split(/\s+/).length, 0);
/** A calm reader: 170 words a minute. */
const read = (texts: string[]) => words(texts) / 170;
/** Seconds for a picture, and to think about a question. */
const LOOK = 4, THINK = 15;
/** Minutes to understand a build, and to write one line of it. */
const PLAN = 2, LINE = 0.5;
/** Seconds to find what fits into a part of a build, after a look at its code. */
const FIND = 40, SCAN = 15;

export function stepMinutes(s: Step): number {
  switch (s.kind) {
    case "show": return read(s.beats.map((b) => b.say)) + (s.beats.length * LOOK) / 60;
    case "rest": return read([s.say]);
    case "build": return s.parts ? read([...s.parts.flatMap((p) => [p.say, ...(p.python ?? []).flatMap((x) => [x.code, x.means])]), ...s.then]) + (s.parts.length * (SCAN + FIND)) / 60 : read([...s.task, ...s.then]) + PLAN + LINE * s.solution.split("\n").filter((l) => l.trim()).length;
    default: return read([...(s.teach ?? []), s.ask, ...s.then, ...("options" in s ? s.options : "items" in s ? s.items : [])]) + THINK / 60;
  }
}
const sum = (steps: Step[]) => steps.reduce((n, s) => n + stepMinutes(s), 0);

/** The time up to the place to stop. A lesson without such a place has only one time. */
export function ideaMinutes({ steps }: Pick<Lesson, "steps">): number | undefined {
  const rest = steps.findIndex((s) => s.kind === "rest");
  return rest < 0 ? undefined : Math.round(sum(steps.slice(0, rest + 1)));
}

/** The whole lesson with its three cases. */
export const minutesFor = ({ steps }: Pick<Lesson, "steps">, cases: { ask: string; options: { text: string; why: string }[]; ok: number }[]) =>
  sum(steps) + read(cases.flatMap((c) => [c.ask, ...c.options.map((o) => o.text), c.options[c.ok]!.why])) + (cases.length * THINK) / 60;
