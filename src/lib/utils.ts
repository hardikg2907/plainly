import { type ClassValue, clsx } from "clsx";

/**
 * When two classes set the same thing, the last one wins, so a caller can change a component.
 * tailwind-merge does this for every class that exists and is a tenth of the first page's JavaScript. This table has
 * the classes of this site. utils.test.ts compares the two for every class in the source.
 */
const LENGTH = "(-(xs|sm|base|lg|[2-9]?xl|\\d+(\\.\\d+)?|\\[[\\d.][^\\]]*\\]))";
const SIDES = { "": "x y t r b l", x: "r l", y: "t b" };
const sides = (p: string) => Object.entries(SIDES).map(([s, more]) => [p + s, more.split(" ").map((m) => p + m).join(" ")]);
/** A group, and the smaller groups that it also sets. */
const COVERS: Record<string, string> = {
  ...Object.fromEntries([...sides("p"), ...sides("m"), ...sides("border-w-")]),
  gap: "gap-x gap-y", size: "w h", "font-size": "leading", flex: "shrink grow", overflow: "overflow-x overflow-y",
  rounded: "rounded-t rounded-b rounded-l rounded-r rounded-tl rounded-tr rounded-bl rounded-br",
  inset: "inset-x inset-y top right bottom left", "inset-x": "left right", "inset-y": "top bottom",
  "place-content": "justify", "place-items": "items", "border-color": "border-color-t border-color-b border-color-l",
  "line-clamp": "display overflow", truncate: "overflow overflow-x overflow-y whitespace",
  "sr-only": "position size w h p px py pt pr pb pl m mx my mt mr mb ml overflow overflow-x overflow-y whitespace",
};
/** The first match gives the group. `$1` is a part of the name. */
const GROUPS = ([
  ["(?:inline-)?(?:block|flex|grid)|inline|table|contents|hidden", "display"],
  ["static|fixed|absolute|relative|sticky", "position"],
  ["(sr-only|truncate|break-words)", "$1"],
  ["outline-(?:none|hidden)", "outline"],
  [`text${LENGTH}`, "font-size"], ["text-(?:left|center|right|start|end)", "text-align"], ["text-(?:balance|pretty|nowrap|wrap)", "text-wrap"], ["text-.+", "text-color"],
  ["font-(?:sans|serif|mono)", "font-family"], ["font-.+", "font-weight"],
  ["border-(?:collapse|separate)", "border-collapse"], ["border-(?:solid|dashed|none)", "border-style"],
  [`border(?:-([xytrbl]))?${LENGTH}?`, "border-w-$1"], ["border-([tbl])-.+", "border-color-$1"], ["border-.+", "border-color"],
  ["flex-(?:row|col)(?:-reverse)?", "flex-direction"], ["flex-(?:no)?wrap", "flex-wrap"],
  ["break-(?:normal|all|keep)", "break"],
  ["(rounded-[trbl][lr]?)-.+", "$1"], ["(rounded|shadow|transition|shrink|grow)(?:-.+)?", "$1"],
  ["((?:gap|overflow|translate|inset)-[xy]|(?:min|max)-[wh]|line-clamp|underline-offset|place-(?:items|content)|grid-cols)-.+", "$1"],
  ["([pm][xytrbl]?|gap|size|[wh]|top|right|bottom|left|inset|z|opacity|animate|leading|bg|scale|duration|ease|cursor|fill|origin|overflow|whitespace|flex|items|self|justify)-.+", "$1"],
] as const).map(([pattern, group]) => [new RegExp(`^-?(?:${pattern})$`), group] as const);

function groupOf(name: string) {
  for (const [pattern, group] of GROUPS) {
    const found = pattern.exec(name);
    if (found) return group.replace("$1", found[1] ?? "");
  }
  return null;
}

const known = new Map<string, string>();
function merge(classes: string) {
  const old = known.get(classes);
  if (old !== undefined) return old;
  const taken = new Set<string>();
  const out: string[] = [];
  for (const c of classes.split(/\s+/).reverse()) {
    // The name comes after the last colon outside brackets: `hover:`, `data-[state=open]:`, `[&_svg]:`.
    const name = /(?:[^:[\]]|\[[^\]]*\])*$/.exec(c)![0];
    const group = groupOf(name), when = c.slice(0, c.length - name.length);
    if (group !== null) {
      if (taken.has(when + group)) continue;
      for (const g of [group, ...(COVERS[group]?.split(" ") ?? [])]) taken.add(when + g);
    }
    out.unshift(c);
  }
  const result = out.join(" ");
  known.set(classes, result);
  return result;
}

export const cn = (...inputs: ClassValue[]) => merge(clsx(inputs));
