import type { Gaps } from "./progress-data";

/** Everything in a build that can change alone, by its key in `times`: the place, each right part, each opened answer and each gap. */
export function gapParts(key: string, g?: Gaps) {
  const out: Record<string, string | string[]> = {};
  if (g) {
    out[key] = g.at + (g.alone ? "a" : "");
    g.right.forEach((texts, i) => { if (texts.length) out[`${key}.${i}`] = texts; });
    g.typed.forEach((texts, i) => texts.forEach((t, j) => { if (t) out[`${key}.${i}.${j}`] = t; }));
    for (const i of g.shown) out[`${key}.${i}.shown`] = "1";
  }
  return out;
}
