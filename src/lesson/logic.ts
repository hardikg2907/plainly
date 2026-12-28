import type { AskStep, Lesson, Panel, Pipe, Step } from "@/content/types";
import { titleOf } from "./titles.data";

/** A chosen option, a typed number, the order clicked, or a page id. */
export type Answer = number | string | string[];

/** A step with a question that has an answer. */
export const isAsk = (step: Step | undefined): step is AskStep => step !== undefined && ["choice", "order", "number", "pick-page"].includes(step.kind);

export function isRight(step: AskStep, answer: Answer) {
  switch (step.kind) {
    case "choice": return answer === step.ok;
    case "order": return Array.isArray(answer) && answer.join("\n") === step.items.join("\n");
    case "number": return typeof answer === "number" && Math.abs(answer - step.value) <= step.tolerance + 1e-9;
    case "pick-page": return answer === step.page;
  }
}

export const withUnit = (n: number, unit?: string) => `${n.toLocaleString("en-US", { maximumFractionDigits: 6 })}${unit ? (unit === "%" ? "%" : ` ${unit}`) : ""}`;

export function correctText(step: AskStep) {
  switch (step.kind) {
    case "choice": return step.options[step.ok]!;
    case "order": return step.items.join("\n");
    case "number": return withUnit(step.value, step.unit);
    case "pick-page": return titleOf[step.page]!;
  }
}

const THOUSANDS = /^-?\d{1,3}([, ]\d{3})+(\.\d+)?$/;
/** Reads "0.5", "0,5", "1/2", "42%", "€3" and "9 chunks". A comma can stand for a point, so only a large answer makes "147,456" a large number. */
export function readNumber(text: string, { value = 0, unit = "" }: { value?: number; unit?: string } = {}) {
  let typed = text.trim().replace(/^[−–]/, "-").replace(/^[€$£]\s*/, "");
  for (const end of [unit, unit.replace(/s$/, ""), "%"]) if (end && typed.toLowerCase().endsWith(end.toLowerCase())) typed = typed.slice(0, -end.length).trim();
  if (value >= 1000 && THOUSANDS.test(typed)) typed = typed.replace(/[, ]/g, "");
  const [a = "", b, c] = typed.replaceAll(",", ".").split("/");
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

/** The same key always gives the same order. */
function shuffled(items: number[], key: string) {
  const out = [...items];
  let seed = [...key].reduce((a, ch) => Math.imul(a ^ ch.charCodeAt(0), 16777619), 2166136261);
  for (let i = out.length - 1; i > 0; i--) {
    seed = Math.imul(seed ^ (seed >>> 15), 2246822507) + 1;
    const k = ((seed ^ (seed >>> 13)) >>> 0) % (i + 1);
    [out[i], out[k]] = [out[k]!, out[i]!];
  }
  return out;
}
/** Names that carry their own order, such as "Page A" and "Page B". */
const NAMED = /^\w+ [A-D1-4]$/;
/**
 * The options of a choice in the order on screen, as places in `options`. The right one takes each place about equally often in a lesson.
 * Only the lesson and the step number decide, so Back, a reload or a new wording does not move an option.
 */
export function optionOrder(lesson: Lesson, step: number): number[] {
  const s = lesson.steps[step]!;
  if (s.kind !== "choice") return [];
  const all = s.options.map((_, i) => i);
  if (s.options.every((o) => NAMED.test(o))) return all;
  const nth = lesson.steps.slice(0, step).filter((x) => x.kind === "choice").length;
  const place = shuffled(all, `${lesson.id}/${Math.floor(nth / all.length)}`)[nth % all.length]!;
  const out = shuffled(all.filter((i) => i !== s.ok), `${lesson.id}/${step}`);
  out.splice(place, 0, s.ok);
  return out;
}

const pipesOf = (s: Step): (Pipe | undefined)[] => (s.kind === "show" ? s.beats.map((b) => b.pipe ?? s.pipe) : isAsk(s) ? [s.pipe, s.pipeAfter] : [s.pipe]);
/** The diagram at one moment. A moment without its own diagram keeps the last one. `at` is a beat, or 1 after an answer. */
export function pipeAt(lesson: Lesson, step: number, at: number): Pipe | undefined {
  for (let i = step; i >= 0; i--) {
    const all = pipesOf(lesson.steps[i]!);
    for (let k = i === step ? Math.min(at, all.length - 1) : all.length - 1; k >= 0; k--) if (all[k]) return all[k];
  }
  return undefined;
}
/** True when the diagram is the subject of a beat: something in it is new, or the beat has no other picture. */
export function pipeChanges(lesson: Lesson, step: number, at: number) {
  const s = lesson.steps[step]!, own = s.kind === "show" ? (s.beats[at]?.pipe ?? s.pipe) : undefined;
  if (!own) return false;
  if (s.kind === "show" && (s.wide || !panelAt(lesson, step, at))) return true;
  const before = at > 0 ? pipeAt(lesson, step, at - 1) : step > 0 ? pipeAt(lesson, step - 1, 99) : undefined;
  return JSON.stringify(before) !== JSON.stringify(own);
}
export function panelAt(lesson: Lesson, step: number, at: number): Panel | undefined {
  const s = lesson.steps[step]!;
  return s.kind === "show" ? (s.beats[at]?.panel ?? s.panel) : (at > 0 && isAsk(s) && s.panelAfter) || s.panel;
}
export const allPipes = (lesson: Lesson) => lesson.steps.flatMap(pipesOf).filter((p) => p !== undefined);
/** The show step that taught the idea of a question. */
export function lastShow(lesson: Lesson, step: number) {
  for (let i = step - 1; i >= 0; i--) if (lesson.steps[i]!.kind === "show") return i;
  return -1;
}

/** True when a question has a picture that the reader needs in order to answer. A piece of text stands above its question, and not at the side. */
export const needsPicture = (lesson: Lesson, step: number) => { const { panel } = lesson.steps[step]!; return panel !== undefined && panel.p !== "piece"; };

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
