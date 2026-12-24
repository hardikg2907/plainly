import { cpSync, mkdirSync, readFileSync } from "node:fs";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { bakeContent } from "./scripts/bake.ts";
import { earlyRoute, firstPageLimit } from "./scripts/first-page.ts";

// The preview server sends the same headers as production, so a blocked script shows up before a deploy.
const rules = JSON.parse(readFileSync(new URL("./vercel.json", import.meta.url), "utf8")) as { headers: { headers: { key: string; value: string }[] }[] };
const headers = Object.fromEntries(rules.headers[0]!.headers.map((h) => [h.key, h.value]));

// The address of the site, such as "https://example.com". Set it here when it is final. Some apps show the share image only with a full address.
const SITE = "";

const siteAddress = () => ({ name: "site-address", transformIndexHtml: (html: string) => html.replaceAll("%SITE%", SITE) });

// Python for the by-hand drills is served from this site, not from a CDN.
const python = () => {
  const from = new URL("./node_modules/pyodide/", import.meta.url).pathname;
  const to = new URL("./public/pyodide/", import.meta.url).pathname;
  return {
    name: "copy-python",
    buildStart() {
      mkdirSync(to, { recursive: true });
      for (const f of ["pyodide.mjs", "pyodide.asm.mjs", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"]) cpSync(from + f, to + f);
    },
  };
};

export default defineConfig({
  plugins: [siteAddress(), bakeContent(), react(), tailwindcss(), python(), firstPageLimit(), earlyRoute()],
  resolve: { alias: { "@": new URL("./src", import.meta.url).pathname } },
  worker: { format: "es" },
  server: { port: 4801 },
  preview: { port: 4802, headers },
  // Every browser that runs this code knows modulepreload.
  build: { target: "es2023", modulePreload: { polyfill: false } },
});
