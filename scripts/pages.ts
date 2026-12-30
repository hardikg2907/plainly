import { existsSync, readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { createServer, isRunnableDevEnvironment, type Plugin, type PluginOption, type Rollup } from "vite";
import type { EvaluatedModules } from "vite/module-runner";
import { LESSON_IDS } from "../src/content/order.ts";
import type * as Agents from "./agents.ts";
import { toHtml } from "./html.ts";
import type * as Written from "../src/written.tsx";

const ROOT = new URL("..", import.meta.url).pathname;
const SRC = `${ROOT}src/`;

/**
 * The most that a page of each kind may load before it works, in gzipped kilobytes: its JavaScript, and its HTML.
 * They are for ten lessons. Every page has a short entry for each lesson, so each further one adds PER_LESSON.
 * The HTML of a lesson holds its whole text, for a reader without scripts, so a deep lesson needs more than the other pages.
 * The words page lists every word, and each word has an address of its own. So each one adds PER_WORD to its HTML.
 */
const PER_LESSON = 0.35, PER_WORD = 0.1;
/**
 * A page may go this far over its number before the build stops. The limits are for accidents, such as a page that loads the texts of all lessons.
 * New content adds up to 3 KB, which no reader notices, so nobody has to change a number or cut a text for it.
 */
const ROOM = { js: 10, html: 5 };
const LIMITS: Record<string, { js: number; html: number }> = {
  // The HTML holds the whole picture of the course, so that it shows before any script runs.
  home: { js: 107, html: 10 },
  // Course, Practice and Interview load the drawings of all lessons, with their movements. A planned chapter also loads the objects of the first page. 125, because a drawing with a movement takes about 0.8 KB, twice what PER_LESSON gives.
  course: { js: 125, html: 11 },
  // 186, because the shared code holds the line of every lesson, and the start of a lesson plays its drawing.
  // 27, because a lesson page repeats all its words for a reader without scripts, and the longest takes 26 KB.
  lesson: { js: 186, html: 27 },
  // 139, for the same shared code, and because a round loads the pictures that its lesson shares with others.
  round: { js: 139, html: 11 },
  // 117 for both, because they draw every lesson, as Course does.
  practice: { js: 117, html: 11 },
  interview: { js: 117, html: 11 },
  question: { js: 106, html: 11 },
  // 126, because one file holds the text of all drills, about 0.8 KB for each, and 1.5 KB for one with several jobs.
  drill: { js: 126, html: 11 },
  project: { js: 117, html: 11 },
  // 126, because the words page loads every word and every small drawing, and each lesson of the chapter on evaluation adds more words than the earlier ones.
  // 7, because the words of that chapter hold longer texts, with a second name for many of them.
  words: { js: 126, html: 7 },
  // Progress shows the course as a picture, and Readiness lists the questions of every written lesson.
  other: { js: 132, html: 12 },
};
export function kindOf(path: string) {
  if (path === "/") return "home";
  if (path === "/course" || path.startsWith("/chapter/")) return "course";
  if (/^\/(practice|drills|build)$/.test(path)) return "practice";
  if (path === "/interview") return "interview";
  return Object.entries({ interview: "question", lesson: "lesson", follow: "round", drills: "drill", build: "project", words: "words" }).find(([start]) => path.split("/")[1] === start)?.[1] ?? "other";
}
export interface Size { path: string; js: number; /** The whole page. Only the longest of each kind is zipped, because that takes time. */ html: string; files: string[] }
const zipped = (text: string) => gzipSync(text).length / 1000;
/** The largest page of each kind, and what is wrong with the ones that are over their limit. */
export function weigh(sizes: Size[], limits = LIMITS, lessons = 10) {
  const faults: string[] = [], lines: string[] = [];
  const words = sizes.filter((s) => s.path.startsWith("/words/")).length;
  for (const [kind, { js, html }] of Object.entries(limits)) for (const part of ["js", "html"] as const) {
    const limit = part === "js" ? Math.round(js + PER_LESSON * (lessons - 10)) + ROOM.js : html + (kind === "words" ? PER_WORD * words : 0) + ROOM.html;
    const weight = (s: Size) => (part === "js" ? s.js : s.html.length);
    const top = sizes.filter((s) => kindOf(s.path) === kind).sort((a, b) => weight(b) - weight(a))[0];
    if (!top) continue;
    const size = part === "js" ? top.js : zipped(top.html);
    const text = `${kind}: ${size.toFixed(1)} of ${Number(limit.toFixed(1))} KB ${part === "js" ? "JavaScript" : "HTML"} (${top.path})`;
    lines.push(text);
    if (size > limit) faults.push(part === "js" ? `${text}\n    ${top.files.join("\n    ")}` : text);
  }
  return { faults, lines };
}

type Chunk = Rollup.OutputChunk;
const chunksOf = (bundle: Rollup.OutputBundle) => Object.values(bundle).filter((f): f is Chunk => f.type === "chunk");
/** The chunks and everything that they import before they can run. */
function needs(start: Chunk[], all: Chunk[]) {
  const out = new Set<Chunk>();
  const add = (c: Chunk | undefined) => { if (c && !out.has(c)) { out.add(c); c.imports.forEach((f) => add(all.find((x) => x.fileName === f))); } };
  start.forEach(add);
  return [...out];
}

/** Files that hold only data, so every page can share one copy. The search results behind them take most of the time of a page. */
const DATA = /\/src\/(?:content\/|data\/|lib\/(?:search|measured)\.ts|[\w/-]+\.data\.ts)/;
/** Forgets every module that can remember an earlier page. Data stays, but only when all that it imports is data too. */
export function forget(modules: EvaluatedModules) {
  const all = modules.idToModuleMap, kept = new Map<string, boolean>();
  const keep = (id: string): boolean => {
    const old = kept.get(id);
    if (old !== undefined) return old;
    // Set before the imports are read, so that two files that import each other do not loop.
    kept.set(id, DATA.test(id));
    const ok = DATA.test(id) && [...(all.get(id)?.imports ?? [])].every(keep);
    kept.set(id, ok);
    return ok;
  };
  for (const [id, node] of [...all]) if (!keep(id)) modules.removeModule(node);
}
/** The files that import() asked for since the last page. They tell which files a page loads, so nobody keeps a list. */
const asked = new Set<string>();
const watchImports = (): Plugin => ({
  name: "watch-imports",
  // After import.meta.glob has become import().
  enforce: "post",
  transform(code, id) {
    if (!id.startsWith(SRC) || !code.includes("import(")) return null;
    return code.replace(/(?<![\w.])import\(("(@\/|\.{1,2}\/)([^"]+)")\)/g, (all, _quoted, start: string, rest: string) => {
      const file = (start === "@/" ? SRC + rest : new URL(start + rest, `file://${id}`).pathname).replace(/\.tsx?$/, "");
      return `(globalThis.askedFor?.(${JSON.stringify(file)}), ${all})`;
    });
  },
});

/**
 * What waits for the app, because the page was written for a new reader on another day.
 * For a reader with saved progress, "text" keeps the heading, and "main" keeps only the menu, or the title of a lesson.
 * "date" keeps the heading for everyone, because its calendar can have another height today. "same" is the same page for everyone.
 */
export function waits(path: string) {
  if (/^\/(progress|readiness)$/.test(path)) return "date";
  if (/^\/((course|check)$|(chapter|lesson|follow|interview)\/)/.test(path)) return "main";
  return /^\/(words|privacy|terms|signed-in)/.test(path) || path === "/" ? "same" : "text";
}

const attr = (s: string) => s.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");

/** The title, the description and the share data of one page. `useTitle` sets the same title when the reader moves on inside the app. */
export function head(frame: string, site: string, path: string, { title, description, robots, same }: Agents.Meta) {
  const set = (html: string, tag: RegExp, value: string) => {
    if (!tag.test(html)) throw new Error(`index.html has no ${tag.source}`);
    return html.replace(tag, (_, before: string) => `${before}${attr(value)}`);
  };
  let html = frame;
  // The first page keeps the words of index.html, which describe the whole site.
  if (path !== "/") {
    const full = `${title} · Plainly`;
    html = set(html, /(<title>)[^<]*/, full);
    html = set(html, /(<meta name="description" content=")[^"]*/, description);
    html = set(html, /(<meta property="og:title" content=")[^"]*/, full);
    html = set(html, /(<meta property="og:description" content=")[^"]*/, description);
  }
  html = set(html, /(<meta property="og:url" content=")[^"]*/, site + path);
  const more = robots ? `<meta name="robots" content="${robots}" />` : `<link rel="canonical" href="${attr(site + (same ?? path))}" />`;
  return html.replace("</head>", () => `  ${more}\n  </head>`);
}

const NO_SCRIPT = /<noscript>[^]*?<\/noscript>/;
/** A lesson and a drill show one part at a time, so without the app the whole text stands under the first part. */
export function withText(page: string, path: string, markdown: string | undefined) {
  if (!markdown || !/^\/(lesson|drills)\//.test(path)) return page;
  // The page has the title already, and its own address leads nowhere new.
  const text = toHtml(markdown.replace(/^# .*\n/, "").replace(/ \[Open the interactive \w+\]\([^)]+\)\./, "")).replace(/href="(\/lesson\/[a-z0-9-]+)\.md"/g, 'href="$1"');
  if (!NO_SCRIPT.test(page)) throw new Error("index.html has no <noscript>.");
  return page.replace(NO_SCRIPT, () => `<noscript><article class="no-script"><p>The buttons on this page need JavaScript. Here is the whole text.</p>${text}</article></noscript>`);
}

/** Writes one HTML file for each address, so a page shows its text before any script runs, and also without one. */
export const pages = (site: string): PluginOption => ({
  name: "pages",
  apply: "build",
  enforce: "post",
  async generateBundle(_, bundle) {
    const index = bundle["index.html"];
    if (index?.type !== "asset") return this.error("The pages need index.html, and it is not in the build.");
    const server = await createServer({
      configFile: false, root: ROOT, appType: "custom", logLevel: "error", mode: "production",
      server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true },
      plugins: [watchImports()], resolve: { alias: { "@": SRC.slice(0, -1) } },
    });
    const { ssr } = server.environments;
    if (!isRunnableDevEnvironment(ssr)) return this.error("Vite can't run the pages in this process.");
    const agents: typeof Agents = await ssr.runner.import(`${ROOT}scripts/agents.ts`);
    const all = chunksOf(bundle), main = new Set(needs(all.filter((c) => c.isEntry), all));
    const font = Object.keys(bundle).find((f) => /hyperlegible-next-latin-wght-normal/.test(f)) ?? this.error("The font of the first paint is not in the build.");
    const source = readFileSync(`${ROOT}public/early.js`, "utf8").replace(/^\s*\/\/.*\n/gm, "");
    // Under a name with a hash, the browser keeps it, and a second visit does not wait for it.
    const early = this.getFileName(this.emitFile({ type: "asset", name: "early.js", source }));
    const frame = String(index.source).replace('<script src="/early.js"></script>', `<script src="/${early}" data-font="/${font}"></script>`);
    if (!frame.includes(early)) this.error("index.html does not load /early.js.");

    const files = agents.files(site);
    for (const [fileName, source] of Object.entries(files)) this.emitFile({ type: "asset", fileName, source });

    (globalThis as { askedFor?: (file: string) => void }).askedFor = (file) => asked.add(file);
    const sizes: Size[] = [];
    const weights = new Map(all.map((c) => [c, zipped(c.code)]));
    for (const path of [...agents.PATHS, ...Object.keys(agents.SAME)]) {
      // A fresh copy of the app for each page, because a part that an earlier page loaded would not be asked for again.
      asked.clear();
      forget(ssr.runner.evaluatedModules);
      const { write }: typeof Written = await ssr.runner.import(`${SRC}written.tsx`);
      const html = await write(path);
      if (/<script|<template|<!--\$[?!]-->/.test(html)) this.error(`${path} is not complete without a script.`);
      const own = needs(all.filter((c) => c.facadeModuleId && asked.has(c.facadeModuleId.replace(/\.tsx?(\?.*)?$/, ""))), all).filter((c) => !main.has(c));
      const css = [...new Set(own.flatMap((c) => [...(c.viteMetadata?.importedCss ?? [])]))];
      const links = [...css.map((f) => `<link rel="stylesheet" crossorigin href="/${f}">`), ...own.map((c) => `<link rel="modulepreload" crossorigin href="/${c.fileName}">`)];
      const twin = path === "/" ? "llms.txt" : `${path.slice(1)}.md`;
      if (files[twin]) links.push(`<link rel="alternate" type="${path === "/" ? "text/plain" : "text/markdown"}" href="/${twin}">`);
      const page = withText(head(frame, site, path, agents.metaOf(path)), path, files[`${path.slice(1)}.md`])
        .replace("</head>", () => `  ${links.join("\n    ")}\n  </head>`)
        .replace('<div id="root"></div>', () => `<div id="root" data-written="${waits(path)}" data-still>${html}</div>`);
      if (path === "/") index.source = page;
      else this.emitFile({ type: "asset", fileName: `${path.slice(1)}.html`, source: page });
      const code = [...main, ...own];
      const weighed = code.map((c) => ({ name: c.fileName, kb: weights.get(c)! })).sort((a, b) => b.kb - a.kb);
      sizes.push({ path, js: weighed.reduce((sum, c) => sum + c.kb, 0), html: page, files: weighed.map((c) => `${c.kb.toFixed(1).padStart(6)} KB  ${c.name}`) });
    }
    await server.close();
    const { faults, lines } = weigh(sizes, LIMITS, LESSON_IDS.length);
    if (faults.length) this.error(`These pages are too large. They are far over their usual size, so look for a file that they should not load. When all of it is needed, raise the limit in scripts/pages.ts with a reason.\n  ${faults.join("\n  ")}`);
    this.info(`${sizes.length} pages for ${attr(site)}. The largest of each kind, gzipped:\n  ${lines.join("\n  ")}`);
  },
});

/** `vite preview` shows the first page for an unknown address. This gives the answer of the real host: the page 404.html, and the redirects of vercel.json. */
export const likeTheHost = (redirects: { source: string; destination: string }[]): Plugin => ({
  name: "like-the-host",
  configurePreviewServer(server) {
    const dist = `${server.config.root}/`.replace(/\/+$/, "/"), out = server.config.build.outDir, dir = out.startsWith("/") ? out : dist + out;
    server.middlewares.use((req, res, next) => {
      const path = decodeURI(new URL(req.url ?? "/", "http://x").pathname), to = redirects.find((r) => r.source === path)?.destination ?? (/.\/$/.test(path) ? path.replace(/\/+$/, "") : undefined);
      if (to) return void res.writeHead(307, { Location: to }).end();
      if (path === "/" || path.includes("..") || existsSync(dir + path) && /\.\w+$/.test(path) || existsSync(`${dir}${path}.html`)) return next();
      res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" }).end(readFileSync(`${dir}/404.html`));
    });
  },
});
