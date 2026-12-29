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
