/** `npm run play`: plays the built site in a real browser, reports faults and writes the screens to `.play/`. */
import { existsSync, globSync, mkdirSync, readdirSync, rmSync, statSync } from "node:fs";
import { homedir } from "node:os";
import type { AddressInfo } from "node:net";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { createServer, isRunnableDevEnvironment, preview } from "vite";
import { desktopOf, playsWrong, readArgs } from "./rules.ts";
import { report } from "./report.ts";
import { type Content, type Job, type Result, walk } from "./walk.ts";

const ROOT = fileURLToPath(new URL("../..", import.meta.url)).replace(/\/$/, "");
const OUT = `${ROOT}/.play`;
/** More pages at a time need more memory than a 16 GB machine has free. */
const AT_ONCE = 5;

function browserPath() {
  const cache = `${homedir()}/.cache/puppeteer/chrome-headless-shell`;
  const list = (folder: string) => (existsSync(folder) ? readdirSync(folder) : []);
  const newest = list(cache).sort((a, b) => b.localeCompare(a, "en", { numeric: true }))
    .flatMap((v) => list(`${cache}/${v}`).map((p) => `${cache}/${v}/${p}/chrome-headless-shell`)).find((f) => existsSync(f));
  const path = process.env.PLAINLY_BROWSER || newest;
  if (!path || !existsSync(path)) throw new Error(`No browser found. Set PLAINLY_BROWSER to a chrome-headless-shell, or install one in ${cache}.`);
  // A headless copy of the desktop app takes over the links that the user clicks.
  if (path.includes("Google Chrome.app")) throw new Error("Use chrome-headless-shell, not Google Chrome.");
  return path;
}

/** The content is TypeScript with imports that only Vite can follow. */
async function readContent(): Promise<Content> {
  const server = await createServer({
    configFile: false, root: ROOT, appType: "custom", logLevel: "error",
    server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true },
    resolve: { alias: { "@": `${ROOT}/src` } },
  });
  try {
    const { ssr } = server.environments;
    if (!isRunnableDevEnvironment(ssr)) throw new Error("Vite can't read the content in this process.");
    const load = (file: string) => ssr.runner.import(`${ROOT}/src/${file}`);
    const { LESSONS } = await load("content/lessons/index.ts");
    const logic = await load("lesson/logic.ts");
    const { LETTERS } = await load("lesson/step.tsx");
    const rounds: Content["rounds"] = {};
    for (const f of readdirSync(`${ROOT}/src/content/follow`)) if (!f.includes(".test.")) rounds[f.replace(/\.ts$/, "")] = (await load(`content/follow/${f}`)).round;
    return { lessons: LESSONS, cases: (await load("content/all-checks.ts")).CHECKS, rounds, pages: (await load("lesson/space/space.data.ts")).PAGES, logic, letters: LETTERS, plain: (await load("lib/markup.ts")).plain };
  } finally {
    await server.close();
  }
}

async function main() {
  if (!existsSync(`${ROOT}/dist/index.html`)) throw new Error("There is no built site. Run `npm run build` first.");
  const built = statSync(`${ROOT}/dist/index.html`).mtimeMs;
  if (globSync("src/**/*.{ts,tsx,css,json}", { cwd: ROOT }).some((f) => !f.includes(".test.") && statSync(`${ROOT}/${f}`).mtimeMs > built)) throw new Error("The built site is older than the code. Run `npm run build` first.");
  const content = await readContent();
  const args = readArgs(process.argv.slice(2), content.lessons.map((l) => l.id));
  const desktop = desktopOf(args.sizes);

  const targets = [
    ...args.names.map((id) => ({ name: id, path: `/lesson/${id}`, lesson: content.lessons.find((l) => l.id === id)! })),
    ...args.paths.map((path) => {
      const id = /^\/follow\/([^/]+)$/.exec(path)?.[1];
      if (id && !Object.hasOwn(content.rounds, id)) throw new Error(`There is no follow-up round "${id}".`);
      return { name: path.replace(/\W+/g, "-").replace(/^-|-$/g, "") || "home", path, round: id ? content.rounds[id] : undefined };
    }),
  ];
  for (const t of targets) {
    rmSync(`${OUT}/${t.name}`, { recursive: true, force: true });
    mkdirSync(`${OUT}/${t.name}`, { recursive: true });
  }
  const jobs: Job[] = targets.flatMap((t) => {
    const job = { ...t, out: `${OUT}/${t.name}`, timing: false };
    const plays = args.sizes.map((size) => ({ ...job, size, wrong: playsWrong(size, args.sizes) }));
    return args.timing && ("lesson" in t || t.round) ? [...plays, { ...job, size: desktop, wrong: false, timing: true }] : plays;
  });

  // Port 0 takes a free port, so no other server is in the way. The config of the project sends the strict headers.
  const server = await preview({ root: ROOT, logLevel: "error", preview: { port: 0, host: "127.0.0.1" } });
  try {
    // One browser for each worker. Pages of one browser wait for each other when they take screenshots, and some screenshots fail.
    const executablePath = browserPath();
    const browsers = await Promise.all(Array.from({ length: Math.min(AT_ONCE, jobs.length) }, () => chromium.launch({ executablePath })));
    try {
      const base = `http://127.0.0.1:${(server.httpServer.address() as AddressInfo).port}`;
      // The longest go first, so no long one runs alone at the end.
      const length = (j: Job) => (j.timing ? 1000 : 0) + (j.lesson?.steps.length ?? 0);
      const queue = jobs.map((job, i) => ({ job, i })).sort((a, b) => length(b.job) - length(a.job));
      const results: Result[] = [];
      await Promise.all(browsers.map(async (browser) => {
        for (let next = queue.shift(); next; next = queue.shift()) results[next.i] = await walk(browser, content, base, next.job);
      }));
      await report(browsers, OUT, results.filter((r) => !r.job.timing), args.sizes);
      print(results);
    } finally {
      await Promise.all(browsers.map((b) => b.close()));
    }
  } finally {
    await server.close();
  }
}

function print(results: Result[]) {
  const label = (r: Result) => `${r.job.name} ${r.job.size.name}${r.job.timing ? " timing" : ""}`;
  for (const r of results) console.log(`${label(r)}: ${r.job.timing ? "" : `${r.screens.length} screens, `}${r.faults.length} faults`);
  const list = (title: string, lines: string[]) => { if (lines.length) console.log(`\n${title}\n${lines.join("\n")}`); };
  list("Faults:", results.flatMap((r) => r.faults.map((f) => `  ${label(r)} · ${f}`)));
  list("Notes, which are no faults:", results.flatMap((r) => r.notes.map((a) => `  ${label(r)} · ${a}`)));
  console.log(`\nReport: ${OUT}/<name>/index.html`);
  if (results.some((r) => r.faults.length)) process.exitCode = 1;
}

await main().catch((e: Error) => {
  console.error(e.message);
  process.exitCode = 1;
});
