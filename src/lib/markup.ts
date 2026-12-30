export type Part =
  | { t: "text"; v: string }
  | { t: "bold"; parts: Part[] }
  | { t: "code"; v: string }
  | { t: "word"; id: string; v: string };

/** Reads the three marks that lesson text uses: **bold**, `code` and [[id|text]]. */
export function parse(s: string): Part[] {
  const out: Part[] = [];
  let last = 0;
  for (const m of s.matchAll(/\*\*(.+?)\*\*|`([^`]+)`|\[\[([a-z0-9-]+)(?:\|([^\]]+))?\]\]/g)) {
    if (m.index > last) out.push({ t: "text", v: s.slice(last, m.index) });
    const [all, bold, code, id, label] = m;
    if (bold) out.push({ t: "bold", parts: parse(bold) });
    else if (code) out.push({ t: "code", v: code });
    else out.push({ t: "word", id: id!, v: label ?? id!.replaceAll("-", " ") });
    last = m.index + all.length;
  }
  if (last < s.length) out.push({ t: "text", v: s.slice(last) });
  return out;
}

const flat = (parts: Part[]): string => parts.map((p) => (p.t === "bold" ? flat(p.parts) : p.v)).join("");
/** The same text without marks, for labels and prompts. */
export const plain = (s: string) => flat(parse(s));
/** A page or a reply of a model on one line, without the signs of its layout, which a screen reader would say aloud. */
export const bare = (s: string) => s.replace(/^#+[ \t]*|^\*[ \t]+|\*\*/gm, "").replace(/\s*\n\s*/g, " ");

const SENTENCE = /(?<=[.?!]|[.?!][”’)])\s+(?=[A-Z“`0-9[(])/;
/**
 * The situation and the question in it. The question starts at the last sentence that asks, so "Give two decimal places."
 * stays with it. A question mark inside quotes belongs to the situation.
 */
export function splitAsk(text: string): [situation: string, question: string] {
  const all = text.split(SENTENCE), asks = all.findLastIndex((s) => s.endsWith("?"));
  const from = asks < 0 ? all.length - 1 : asks;
  return [all.slice(0, from).join(" "), all.slice(from).join(" ")];
}

/** A line that is only a calculation, such as "56 ÷ 70 = 0.80", as its two sides. */
export function calculation(line: string): [sum: string, result: string] | null {
  const m = /^([-\d\s.,%()+−×÷²√]+=) ?([-−]?[\d.,]+%?)$/.exec(line);
  return m && /[+−×÷²√]/.test(m[1]!) ? [m[1]!, m[2]!] : null;
}
