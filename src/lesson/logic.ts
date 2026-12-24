import type { Step } from "@/content/types";
import { titleOf } from "@/lib/search";

/** A chosen option, a typed number, the order clicked, a page id, or true for a step with nothing to answer. */
export type Answer = number | string | string[] | true;

export function isRight(step: Step, answer: Answer) {
  switch (step.kind) {
    case "choice": return answer === step.ok;
    case "order": return Array.isArray(answer) && answer.join("\n") === step.items.join("\n");
    case "number": return typeof answer === "number" && Math.abs(answer - step.value) <= step.tolerance + 1e-9;
    case "pick-page": return answer === step.page;
    case "explore": return true;
  }
}

export function correctText(step: Step) {
  switch (step.kind) {
    case "choice": return step.options[step.ok]!;
    case "order": return step.items.join(", then ");
    case "number": return `${step.value}${step.unit ? ` ${step.unit}` : ""}`;
    case "pick-page": return titleOf[step.page]!;
    case "explore": return "";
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
