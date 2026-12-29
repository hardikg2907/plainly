import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
import { bakeContent } from "./scripts/bake.ts";
import { likeTheHost, pages } from "./scripts/pages.ts";

// The preview server sends the same headers as production, so a blocked script shows up before a deploy.
const rules = JSON.parse(readFileSync(new URL("./vercel.json", import.meta.url), "utf8")) as { redirects: { source: string; destination: string }[]; headers: { headers: { key: string; value: string }[] }[] };
const headers = Object.fromEntries(rules.headers[0]!.headers.map((h) => [h.key, h.value]));

// The only place for the address of the site. Some apps show the share image only with a full address.
const SITE = "https://learnplainly.vercel.app";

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
  plugins: [siteAddress(), bakeContent(), react(), tailwindcss(), python(), pages(SITE), likeTheHost(rules.redirects)],
  resolve: { alias: { "@": new URL("./src", import.meta.url).pathname } },
  worker: { format: "es" },
  test: {
    setupFiles: "./scripts/test-setup.ts",
    projects: [
      { extends: true, test: { name: "all", exclude: ["**/node_modules/**", "**/dist/**", "src/lesson/each/**"] } },
      // These files differ only in the lesson, so those on one core share one Python and one page.
      { extends: true, test: { name: "lessons", include: ["src/lesson/each/*.test.tsx"], isolate: false } },
    ],
  },
  server: { port: 4801 },
  preview: { port: 4802, headers },
  // Every browser that runs this code knows modulepreload.
  build: { target: "es2023", modulePreload: { polyfill: false } },
});
