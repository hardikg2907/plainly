import type { BuildPart, BuildStep } from "@/content/types";
import type { Gaps } from "@/lib/store";
import type { Outcome } from "@/worker/client";

/* The gaps in the code of a build: what fits into them, what Python said about them, and that in plain words. */

const GAP = "___";
export const gapsIn = (code: string) => code.split(GAP).length - 1;
/** The code with a text in each gap. */
export const fillIn = (code: string, fills: string[]) => code.split(GAP).map((piece, i) => (i ? (fills[i - 1] ?? "") : "") + piece).join("");
/** The filled parts as one program. */
export const assemble = (parts: Pick<BuildPart, "code">[], fills: string[][]) => fills.map((f, i) => `${fillIn(parts[i]!.code, f).trimEnd()}\n`).join("\n");
/** The code that the last part begins from. */
export const wholeCode = (step: Pick<BuildStep, "play">, parts: BuildPart[], gaps: Gaps) => assemble(parts, gaps.right) + (step.play ? `\n${step.play}\n` : "");
export const isEmpty = (text: string | undefined) => !text?.trim();
export const sameTexts = (a: string[] | undefined, b: string[] | undefined) => Boolean(a && b && a.length === b.length && a.every((t, i) => t === b[i]));

const NEW: Gaps = { at: 0, typed: [], right: [], shown: [] };
/** An answer that was right gets the new names of its code. What the reader types now stays as it is. */
function renamed(parts: BuildPart[], saved: Gaps): Gaps {
  if (!parts.some((p) => p.was)) return saved;
  const now = (texts: string[], i: number) => Object.entries(parts[i]?.was ?? {}).reduce((all, [from, to]) => all.map((t) => t.replace(new RegExp(`\\b${from}\\b`, "g"), to)), texts);
  return { ...saved, right: saved.right.map(now), typed: saved.typed.map((t, i) => (sameTexts(t, saved.right[i]) ? now(t, i) : t)) };
}
/** The saved answers that still fit the lesson. The gaps of a part can change after the reader filled them. */
export function fitting(parts: BuildPart[], old: Gaps = NEW): Gaps {
  const saved = renamed(parts, old);
  const bad = parts.findIndex((p, i) => { const r = saved.right[i]; return !r || r.length !== gapsIn(p.code) || r.some(isEmpty); });
  const right = saved.right.slice(0, bad < 0 ? parts.length : bad);
  return { ...saved, right, at: Math.min(saved.at, right.length), shown: saved.shown.filter((i) => i < right.length) };
}

/** A phone writes curly quotes, and Python knows only straight ones. The length stays, so the cursor does too. */
export const straight = (text: string) => text.replace(/[“”„]/g, '"').replace(/[‘’‚]/g, "'").replace(/\u00a0/g, " ");

const indent = (line: string) => line.length - line.trimStart().length;
const namesOf = (list: string) => list.match(/[A-Za-z_]\w*/g) ?? [];
/** The names that this gap can use inside its own code, the nearest ones first. */
export function namesAt(code: string, gap: number): string[] {
  const lines = code.split("\n"), before = code.split(GAP).slice(0, gap + 1).join(GAP);
  const at = before.split("\n").length - 1, line = lines[at]!;
  const near = [...line.matchAll(/\bfor ([\w, ()]+?) in\b/g)].flatMap((m) => namesOf(m[1]!)), set: string[] = [], params: string[] = [];
  let depth = indent(line);
  for (let i = at - 1; i >= 0; i--) {
    const l = lines[i]!, inside = indent(l) < depth;
    if (!l.trim() || indent(l) > depth) continue;
    const loop = /^\s*for (.+?) in\b/.exec(l), def = /^\s*def \w+\((.*)\)/.exec(l), assigned = /^\s*([A-Za-z_]\w*)\s*=[^=]/.exec(l);
    if (assigned) set.unshift(assigned[1]!);
    else if (inside && loop) near.push(...namesOf(loop[1]!));
    else if (inside && def) params.push(...def[1]!.split(",").flatMap((p) => namesOf(p.split(/[=:]/)[0]!)));
    if (inside) depth = indent(l);
    if (inside && def) break;
  }
  return [...new Set([...near, ...params, ...set])];
}
/** The functions that earlier code made or brought in. */
export const functionsIn = (code: string) => [...new Set([...code.matchAll(/^def (\w+)|^from \w+ import (.+)$/gm)].flatMap((m) => namesOf(m[1] ?? m[2]!)))];

const listOf = (names: string[]) => { const n = names.map((x) => `\`${x}\``); return n.length < 2 ? n.join("") : `${n.slice(0, -1).join(", ")} and ${n.at(-1)}`; };
/** A value as code. A backtick would end it early. */
const value = (text: string) => `\`${text.replaceAll("`", "'")}\``;

export interface Trouble { /** Plain words. */ say: string; /** The message of Python. */ python?: string }
const TIMES = "To multiply, Python needs the sign `*` between two things.";
const SIGNS: Record<string, string> = { "×": "Python does not know the sign ×. To multiply, write `*`.", "·": "Python does not know the sign ·. To multiply, write `*`.", "÷": "Python does not know the sign ÷. To divide, write `/`.", "−": "This minus sign is not the one from the keyboard. Write `-`.", "–": "This minus sign is not the one from the keyboard. Write `-`.", "²": "Python does not know the sign ². Multiply the thing by itself with `*`.", "√": "Python does not know the sign √. Use the function `sqrt`." };

function unknown(name: string, known: string[], allFunctions: string[]) {
  // One name can be both, for example an input that is called like an earlier function.
  const names = [...new Set(known)], functions = [...new Set(allFunctions)].filter((f) => !names.includes(f));
  const all = [...names, ...functions], twin = all.find((n) => n !== name && n.toLowerCase() === name.toLowerCase());
  const glued = names.some((a) => names.some((b) => a + b === name));
  return [
    `Python does not know the name \`${name}\`.`,
    twin ? `Capital letters count, so \`${twin}\` is another name.` : glued ? TIMES : "",
    names.length ? `In this code there ${names.length > 1 ? "are" : "is"} ${listOf(names)}.` : "",
    functions.length ? `You can also use ${functions.length > 1 ? "the functions" : "the function"} ${listOf(functions)}.` : "",
  ].filter(Boolean).join(" ");
}

/** A message of Python in plain words. `names` and `functions` are what the reader can use, where the page knows them. */
export function plainError(python: string, names: string[] = [], functions: string[] = []): string {
  const name = /^NameError: name '(\w+)'/.exec(python)?.[1], key = /^KeyError: (.+)$/.exec(python)?.[1];
  if (name) return unknown(name, names, functions);
  if (key) return `Here Python looks for ${value(key)} in a dictionary, and the dictionary has no such key.`;
  const sign = /^SyntaxError: invalid (?:non-printable )?character '(.)'/u.exec(python)?.[1];
  if (sign) return SIGNS[sign] ?? `Python does not know the sign ${sign}.`;
  if (/invalid decimal literal/.test(python)) return `Python can't read this line. ${TIMES}`;
  if (/^IndentationError|^TabError/.test(python)) return "Python can't read this line. Look at the spaces at its start: lines that belong together need the same number.";
  if (/^SyntaxError.*(never closed|unmatched|unterminated|does not match)/.test(python)) return "Python can't read this line. Look at the signs: each bracket and each quote needs a second one that closes it.";
  if (/^SyntaxError.*Maybe you meant '=='/.test(python)) return "Python can't read this line. To compare two values, write `==`. One `=` gives a name to a value.";
  if (/^SyntaxError/.test(python)) return "Python can't read this line. Look for a sign or a word that does not belong there, or one that is missing.";
  if (/^RecursionError/.test(python)) return "This function calls itself again and again, without an end.";
  if (/^ZeroDivisionError/.test(python)) return "Here Python must divide by 0, and nobody can do that.";
  if (/^IndexError/.test(python)) return "This list has no item at that place. The first item has the place 0.";
  const missing = /^TypeError: .* missing \d+ required positional arguments?: (.+)$/.exec(python)?.[1]!.match(/\w+(?=')/g);
  if (missing) return `This function needs ${missing.length > 1 ? `${missing.length} more values` : "one more value"}: ${listOf(missing)}.`;
  if (/^TypeError/.test(python)) return "Python can't do this with these values. Look at what each name stands for: one number, a list or a text.";
  return "Python can run this line, but it stops with a mistake.";
}

/** The first thing that went wrong, in plain words. `names` and `functions` are what the gap can use. */
export function troubleOf(outcome: Outcome, part: Pick<BuildPart, "tests">, names: string[], functions: string[]): Trouble {
  if (outcome === "slow") return { say: "Your code did not come to an end, so we stopped it after 5 seconds." };
  if (outcome === "crashed") return { say: "Python stopped working. This is not your mistake. Check your answer again." };
  const i = outcome.tests.findIndex((t) => !t.ok), test = outcome.tests[i], error = outcome.error ?? test?.error;
  if (error) return { python: error.text, say: plainError(error.text, names, functions) };
  if (!test) return { say: "This is not the result that we want." };
  const near = part.tests[i]?.near !== undefined ? "about " : "";
  return { say: `${value(test.call)} gives ${test.got === "None" ? "`None`, which means nothing" : value(test.got ?? "")}. It should give ${near}${value(test.want)}.` };
}

/** What a screen reader hears for a field: its line, with a word in each gap. */
export function labelOf(code: string, gap: number) {
  const pieces = code.split(GAP), many = pieces.length > 2;
  const line = pieces.slice(0, gap + 1).join("").split("\n").length;
  const spoken = pieces.map((p, i) => (i ? (many ? `gap ${i}` : "gap") : "") + p).join("").split("\n")[line - 1]!.trim();
  return `${many ? `Gap ${gap + 1} of ${pieces.length - 1}` : "Gap"}, in line ${line}: ${spoken}`;
}
