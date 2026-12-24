import type { AskStep, Lesson, Panel, Pipe, Step } from "@/content/types";
import { titleOf } from "@/lib/search";

/** A chosen option, a typed number, the order clicked, or a page id. */
export type Answer = number | string | string[];

export function isRight(step: AskStep, answer: Answer) {
  switch (step.kind) {
    case "choice": return answer === step.ok;
    case "order": return Array.isArray(answer) && answer.join("\n") === step.items.join("\n");
    case "number": return typeof answer === "number" && Math.abs(answer - step.value) <= step.tolerance + 1e-9;
    case "pick-page": return answer === step.page;
  }
}

export function correctText(step: AskStep) {
  switch (step.kind) {
    case "choice": return step.options[step.ok]!;
    case "order": return step.items.join("\n");
    case "number": return `${step.value}${step.unit ? ` ${step.unit}` : ""}`;
    case "pick-page": return titleOf[step.page]!;
  }
}

/** Reads "0.5", "0,5" and "1/2". */
export function readNumber(text: string) {
  const [a = "", b, c] = text.replaceAll(",", ".").split("/");
  if (c !== undefined || !a.trim() || (b !== undefined && !b.trim())) return null;
  const n = Number(a) / (b === undefined ? 1 : Number(b));
  return Number.isFinite(n) ? n : null;
}

/** A fixed mixed order, so a reload shows the same screen and it is never already solved. */
export function mixed(items: string[]) {
  const weight = (s: string) => [...s].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 10007, 7);
  const out = [...items].sort((a, b) => weight(a) - weight(b));
  return out.join() === items.join() ? out.reverse() : out;
}

const pipesOf = (s: Step): (Pipe | undefined)[] => (s.kind === "show" ? s.beats.map((b) => b.pipe ?? s.pipe) : [s.pipe, s.pipeAfter]);
/** The diagram at one moment. A moment without its own diagram keeps the last one. `at` is a beat, or 1 after an answer. */
export function pipeAt(lesson: Lesson, step: number, at: number): Pipe | undefined {
  for (let i = step; i >= 0; i--) {
    const all = pipesOf(lesson.steps[i]!);
    for (let k = i === step ? Math.min(at, all.length - 1) : all.length - 1; k >= 0; k--) if (all[k]) return all[k];
  }
  return undefined;
}
export function panelAt(lesson: Lesson, step: number, at: number): Panel | undefined {
  const s = lesson.steps[step]!;
  return s.kind === "show" ? (s.beats[at]?.panel ?? s.panel) : (at > 0 && s.panelAfter) || s.panel;
}
export const allPipes = (lesson: Lesson) => lesson.steps.flatMap(pipesOf).filter((p) => p !== undefined);
/** The show step that taught the idea of a question. */
export function lastShow(lesson: Lesson, step: number) {
  for (let i = step - 1; i >= 0; i--) if (lesson.steps[i]!.kind === "show") return i;
  return -1;
}

/**
 * Gives each dot a pile for every state in turn. A dot moves only when its old pile gets smaller,
 * so the reader sees exactly the answers that changed.
 */
export function arrange(states: Record<string, number>[]): Record<string, number[]> {
  let now: Record<string, number[]> = {};
  states.forEach((want, i) => {
    if (i === 0) {
      let n = 0;
      now = Object.fromEntries(Object.entries(want).map(([k, count]) => [k, Array.from({ length: count }, () => n++)]));
      return;
    }
    const spare = Object.entries(now).flatMap(([k, ids]) => ids.slice(want[k] ?? 0));
    now = Object.fromEntries(Object.entries(want).map(([k, count]) => { const kept = (now[k] ?? []).slice(0, count); return [k, [...kept, ...spare.splice(0, count - kept.length)]]; }));
  });
  return now;
}
