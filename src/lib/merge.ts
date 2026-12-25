/* The later class wins when two set the same thing. A small table for the classes of this site, because a table for all of Tailwind takes 8 KB of the first page. */

/** The part before the value says what these classes set. */
const PREFIX = /^-?(?:(size|[wh]|m(?:in|ax)-[wh]|[pm][xytrbl]?|gap(?:-[xy])?|inset(?:-[xy])?|top|right|bottom|left|z|leading|tracking|opacity|duration|delay|ease|cursor|origin|grid-(?:cols|rows)|(?:col|row)-(?:start|end)|col|row|order|basis|scale|rotate|translate(?:-[xy])?|animate|underline-offset|whitespace|overflow(?:-[xy])?|items|justify|self|place-(?:content|items|self)|content|pointer-events|list|will-change|aspect|object|select|resize|fill|shadow|bg|decoration|transition|shrink|grow|break|accent)(?:-|$))/;
/** Classes that need a look at the value. The first match wins. */
const WORDS: [string, RegExp][] = [
  ["display", /^(?:block|inline|inline-block|flex|inline-flex|grid|inline-grid|contents|hidden|list-item|flow-root)$/],
  ["position", /^(?:static|fixed|absolute|relative|sticky)$/],
  ["direction", /^flex-(?:row|col)/], ["wrap", /^flex-(?:no)?wrap/], ["flex", /^flex-/],
  ["divide-$1", /^divide-([xy])$/], ["clamp", /^line-clamp-/], ["collapse", /^border-(?:collapse|separate)$/],
  ["align", /^text-(?:left|center|right|justify|start|end)$/], ["valign", /^align-/], ["text-wrap", /^text-(?:wrap|nowrap|balance|pretty)$/],
  ["text", /^text-(?:xs|sm|base|lg|\d?xl|\[[\d.(clampinx]+.*\])$/], ["ink", /^text-/],
  ["family", /^font-(?:sans|serif|mono)$/], ["weight", /^font-/],
  ["decoration-line", /^decoration-(?:solid|dashed|dotted|wavy|double)$/], ["decoration-width", /^decoration-(?:\d|\[)/],
  ["border-style", /^border-(?:solid|dashed|dotted|none)$/], ["border", /^border(?:-\d+|-\[[\d.]+.*\])?$/],
  ["border-$1", /^border-([xytrbl])(?:-\d+|-\[[\d.]+.*\])?$/], ["border-ink-$1", /^border-([xytrbl])-/], ["border-ink", /^border-/],
  ["rounded-$1", /^rounded-(tl|tr|bl|br|[trbl])(?:-|$)/], ["rounded", /^rounded(?:-|$)/],
  ["outline-offset", /^-?outline-offset-/], ["outline-style", /^outline-(?:hidden|none|dashed|solid)$/], ["outline", /^outline(?:-\d+)?$/], ["outline-ink", /^outline-/],
  ["stroke", /^stroke-\d/], ["stroke-ink", /^stroke-/],
  ["ring-inset", /^inset-ring(?:-\d)?$/], ["ring-inset-ink", /^inset-ring-/], ["line", /^(?:underline|no-underline|line-through)$/], ["truncate", /^truncate$/], ["sr", /^(?:not-)?sr-only$/],
];
/** A class for the whole also takes away the classes for its parts. */
const PARTS: Record<string, string[]> = {
  size: ["w", "h"], gap: ["gap-x", "gap-y"], overflow: ["overflow-x", "overflow-y"], text: ["leading"], flex: ["basis", "grow", "shrink"], clamp: ["display", "overflow"], "place-items": ["items"], "place-content": ["content", "justify"], "place-self": ["self"], translate: ["translate-x", "translate-y"],
  inset: ["inset-x", "inset-y", "top", "right", "bottom", "left"], "inset-x": ["right", "left"], "inset-y": ["top", "bottom"],
  "border-x": ["border-r", "border-l"], "border-y": ["border-t", "border-b"], truncate: ["overflow", "overflow-x", "overflow-y", "whitespace"], sr: ["position", "w", "h", "overflow", "overflow-x", "overflow-y", "whitespace"],
  border: ["border-x", "border-y", "border-t", "border-r", "border-b", "border-l"], "border-ink": ["border-ink-x", "border-ink-y", "border-ink-t", "border-ink-r", "border-ink-b", "border-ink-l"],
  rounded: ["rounded-t", "rounded-r", "rounded-b", "rounded-l", "rounded-tl", "rounded-tr", "rounded-bl", "rounded-br"],
  "rounded-t": ["rounded-tl", "rounded-tr"], "rounded-r": ["rounded-tr", "rounded-br"], "rounded-b": ["rounded-bl", "rounded-br"], "rounded-l": ["rounded-tl", "rounded-bl"],
};
for (const k of ["p", "m"]) Object.assign(PARTS, { [k]: [..."xytrbl"].map((s) => k + s), [`${k}x`]: [`${k}r`, `${k}l`], [`${k}y`]: [`${k}t`, `${k}b`] });

/** "hover:" and the like stand before the last colon that is outside brackets. "[--size:1em]" sets its property directly. */
function read(name: string): [when: string, what: string | undefined] {
  let depth = 0, cut = 0;
  for (let i = 0; i < name.length; i++) {
    const c = name[i]!;
    if (c === "[" || c === "(") depth++;
    else if (c === "]" || c === ")") depth--;
    else if (c === ":" && !depth) cut = i + 1;
  }
  const base = name.slice(cut).replace(/^!|!$/, "");
  const property = /^\[([\w-]+):/.exec(base);
  if (property) return [name.slice(0, cut) + (base === name.slice(cut) ? "" : "!"), `[${property[1]}`];
  const known = WORDS.find(([, test]) => test.test(base));
  return [name.slice(0, cut) + (base === name.slice(cut) ? "" : "!"), known ? base.replace(new RegExp(`${known[1].source}.*`), known[0]) : PREFIX.exec(base)?.[1]];
}
const cache = new Map<string, string>();

export function merge(names: string): string {
  const old = cache.get(names);
  if (old !== undefined) return old;
  const taken = new Set<string>();
  const out = names.split(/\s+/).filter(Boolean).reverse().filter((name) => {
    const [when, what = name] = read(name);
    if (taken.has(when + what)) return false;
    for (const w of [what, ...(PARTS[what] ?? [])]) taken.add(when + w);
    return true;
  }).reverse().join(" ");
  cache.set(names, out);
  return out;
}
