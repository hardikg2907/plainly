import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import { Readable } from "node:stream";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { build, runnerImport, type Connect, type Plugin } from "vite";
import { defineConfig } from "vitest/config";
import { bakeContent } from "./scripts/bake.ts";
import { likeTheHost, pages } from "./scripts/pages.ts";
import { readKeys } from "./server/keys.ts";

// The preview server sends the same headers as production, so a blocked script shows up before a deploy.
const rules = JSON.parse(readFileSync(new URL("./vercel.json", import.meta.url), "utf8")) as { redirects: { source: string; destination: string }[]; headers: { headers: { key: string; value: string }[] }[] };
const headers = Object.fromEntries(rules.headers[0]!.headers.map((h) => [h.key, h.value]));

// The only place for the address of the site. Some apps show the share image only with a full address.
const SITE = "https://learnplainly.vercel.app";

// Decides here whether there is a login, before anything reads the variables. It stops a build that has only some keys.
const login = readKeys(process.env, SITE);
process.env.VITE_LOGIN = login.kind === "off" ? "off" : "on";
if (login.kind !== "off") process.env.VITE_CONTACT = login.contact;

/** Vercel can't read our TypeScript, so the server becomes one file that `api/index.js` loads. */
export const bundleServer = (outDir = "build-server") => build({
  configFile: false,
  root: new URL(".", import.meta.url).pathname,
  mode: "production",
  logLevel: "warn",
  publicDir: false,
  define: { __SITE__: JSON.stringify(SITE) },
  ssr: { noExternal: true, target: "node" },
  build: { ssr: "server/entry.ts", outDir, emptyOutDir: true, target: "node22", rolldownOptions: { output: { entryFileNames: "api.js", codeSplitting: false } } },
});
const server = (): Plugin => ({ name: "server", apply: "build", writeBundle: async () => void (await bundleServer()) });

async function send(req: IncomingMessage, res: ServerResponse, handle: (r: Request) => Promise<Response>, origin: string) {
  const headers = new Headers();
  for (const [name, value] of Object.entries(req.headers)) if (!name.startsWith(":")) for (const one of [value ?? []].flat()) headers.append(name, one);
  const body = req.method === "GET" || req.method === "HEAD" ? {} : { body: Readable.toWeb(req) as ReadableStream, duplex: "half" };
  const answer = await handle(new Request(origin + req.url, { method: req.method, headers, ...body }));
  res.statusCode = answer.status;
  answer.headers.forEach((value, name) => { if (name !== "set-cookie") res.setHeader(name, value); });
  res.setHeader("set-cookie", answer.headers.getSetCookie());
  res.end(Buffer.from(await answer.arrayBuffer()));
}

/** `/api` in `vite dev` and `vite preview`: the pretend login with a store in memory, or else nothing there. */
const api = (): Plugin => {
  const mount = async (middlewares: Connect.Server) => {
    let handle: ((origin: string) => (r: Request) => Promise<Response>) | null = null;
    if (login.kind === "pretend") {
      // Loaded only here, so that reading this file does not pull in the server.
      const load = async <T,>(file: string) => (await runnerImport<T>(new URL(`./server/${file}`, import.meta.url).pathname)).module;
      const [{ createApi }, { memoryAccounts }, { pretendAuth }] = await Promise.all([load<typeof import("./server/api.ts")>("api.ts"), load<typeof import("./server/memory.ts")>("memory.ts"), load<typeof import("./server/pretend.ts")>("pretend.ts")]);
      const accounts = memoryAccounts(), auth = pretendAuth();
      handle = (origin) => createApi({ auth, accounts, origin });
    }
    middlewares.use((req, res, next) => {
      if (!req.url?.startsWith("/api/")) return next();
      if (!handle) return void res.writeHead(404, { "Content-Type": "application/json", "Cache-Control": "no-store" }).end('{"error":"not-found"}');
      // The port is free to differ, so our own address comes from the request.
      const origin = `http://${req.headers.host}`;
      send(req, res, handle(origin), origin).catch(next);
    });
  };
  return { name: "api", configureServer: (s) => mount(s.middlewares), configurePreviewServer: (s) => mount(s.middlewares) };
};

const siteAddress = () => ({ name: "site-address", transformIndexHtml: (html: string) => html.replaceAll("%SITE%", SITE) });

// Python for the by-hand drills is served from this site, not from a CDN.
const python = () => {
  const from = new URL("./node_modules/pyodide/", import.meta.url).pathname;
  const to = new URL("./public/pyodide/", import.meta.url).pathname;
  return {
    name: "copy-python",
    buildStart() {
      mkdirSync(to, { recursive: true });
      for (const f of ["pyodide.mjs", "pyodide.asm.mjs", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"]) copyFileSync(from + f, to + f);
    },
  };
};

export default defineConfig({
  plugins: [siteAddress(), bakeContent(), react(), tailwindcss(), python(), pages(SITE), server(), api(), likeTheHost(rules.redirects)],
  resolve: { alias: { "@": new URL("./src", import.meta.url).pathname } },
  worker: { format: "es" },
  test: {
    // A busy machine can need this long for a test that takes one second alone.
    testTimeout: 30_000,
    // Each worker loads the app and a page of its own. On a laptop, more of them need twice the processor time and end no sooner. GitHub sets its own number.
    maxWorkers: 3,
    projects: [
      // A new page for each file takes longer than its tests. So files on one core share one, and test-fresh.ts empties it before each file.
      { extends: true, test: { name: "all", exclude: ["**/node_modules/**", "**/dist/**", "src/lesson/each/**"], isolate: false, setupFiles: ["./scripts/test-fresh.ts", "./scripts/test-setup.ts"] } },
      // These files differ only in the lesson, so those on one core share one Python and one page.
      { extends: true, test: { name: "lessons", include: ["src/lesson/each/*.test.tsx"], isolate: false, setupFiles: "./scripts/test-setup.ts" } },
    ],
  },
  server: { port: 4801 },
  preview: { port: 4802, headers },
  // Every browser that runs this code knows modulepreload.
  // scripts/pages.ts weighs the pages, so the build does not zip every file only for its list.
  build: { target: "es2023", modulePreload: { polyfill: false }, reportCompressedSize: false },
});
