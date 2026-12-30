import { readFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import { parseAst, type Plugin } from "vite";
import { startRunner } from "./runner.ts";

interface Node { type: string; start: number; end: number; declaration?: Node | null; declarations?: { id: Pattern }[]; id?: { name: string } | null }
interface Pattern { type: string; name?: string; properties?: { value?: Pattern; argument?: Pattern }[]; elements?: (Pattern | null)[]; left?: Pattern; argument?: Pattern }

/** Every name that a pattern such as `{ a, b: c }` declares. */
const namesIn = (p: Pattern): string[] =>
  p.type === "ObjectPattern" ? p.properties!.flatMap((x) => namesIn((x.value ?? x.argument)!))
    : p.type === "ArrayPattern" ? p.elements!.flatMap((x) => (x ? namesIn(x) : []))
      : p.type === "AssignmentPattern" ? namesIn(p.left!)
        : p.type === "RestElement" ? namesIn(p.argument!)
          : [p.name ?? ""];

/** Undefined fields vanish in JSON, and a missing field reads the same, so they do not count as a difference. */
const tidy = (x: unknown): unknown => (Array.isArray(x) ? x.map(tidy) : x && typeof x === "object" && Object.getPrototypeOf(x) === Object.prototype ? Object.fromEntries(Object.entries(x).filter(([, v]) => v !== undefined).map(([k, v]) => [k, tidy(v)])) : x);
const isData = (x: unknown) => typeof x !== "function" && isDeepStrictEqual(tidy(x), JSON.parse(JSON.stringify(x) ?? "null"));

/** Replaces the computed data in a content file with its result. Exported functions keep their source. Returns null when that is not possible. */
export function bakeSource(source: string, values: Record<string, unknown>): string | null {
  const out: string[] = [];
  const kept: string[] = [];
  const dropped: string[] = [];
  for (const node of parseAst(source, { lang: "ts" }).body as unknown as Node[]) {
    const names = (d: Node) => d.declarations?.flatMap((x) => namesIn(x.id)) ?? (d.id ? [d.id.name] : []);
    if (node.type === "ExportNamedDeclaration" && node.declaration) {
      const own = names(node.declaration);
      if (!own.every((n) => n && n in values)) {
        if (/^TS/.test(node.declaration.type)) continue;
        return null;
      }
      if (own.every((n) => isData(values[n]))) out.push(...own.map((n) => `export const ${n} = ${JSON.stringify(values[n])};`));
      else if (own.every((n) => typeof values[n] === "function")) { const text = source.slice(node.start, node.end); out.push(text); kept.push(text); }
      else return null;
    } else if (node.type === "VariableDeclaration" || node.type === "FunctionDeclaration") dropped.push(...names(node));
    else if (node.type === "ImportDeclaration") dropped.push(...source.slice(node.start, node.end).split(/\bfrom\b/)[0]!.match(/[A-Za-z_$][\w$]*/g)!.filter((w) => w !== "import" && w !== "type"));
    else if (!/^TS/.test(node.type)) return null;
  }
  const code = kept.join("\n");
  return dropped.some((n) => !n || new RegExp(`(?<![\\w$.])${n.replaceAll("$", "\\$")}(?![\\w$])`).test(code)) ? null : out.join("\n");
}

/**
 * Lesson and drill texts read their numbers from 163 KB of search results. So do the pictures and the search, through their `.data.ts` files.
 * The build does that reading, so no page loads the results.
 */
export const bakeContent = (): Plugin => {
  let started: ReturnType<typeof startRunner> | undefined;
  return {
    name: "bake-content",
    apply: "build",
    enforce: "pre",
    async load(id) {
      const tables = /\/src\/(lesson|build|search|home)\/[\w/-]+\.data\.ts$/.test(id);
      if (!tables && (!/\/src\/content\/[\w/-]+\.ts$/.test(id) || id.endsWith(".test.ts"))) return null;
      const source = readFileSync(id, "utf8");
      if (!tables && !/^import (?!type\b).*(lib\/(search|measured)|data\/[\w-]+\.json)"/m.test(source) && !/\/content\/(outline|lines)\.ts$/.test(id)) return null;
      const { runner } = await (started ??= startRunner());
      const code = bakeSource(source, await runner.import<Record<string, unknown>>(id));
      if (code === null) this.warn(`${id} is not plain data, so every page that uses it loads the search results.`);
      return code;
    },
    async buildEnd() {
      await (await started)?.close();
      started = undefined;
    },
  };
};
