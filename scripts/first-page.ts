import { gzipSync } from "node:zlib";
import type { Plugin, Rollup } from "vite";

/** Gzipped kilobytes of JavaScript that the first page may need. It has about 10% of room, to catch an accident such as every lesson in the first load. */
const LIMIT = 105;
/** A visit loads the main file and this page. */
const PAGE = "/src/views/home.tsx";

type Chunk = Rollup.OutputChunk;
const chunksOf = (bundle: Rollup.OutputBundle) => Object.values(bundle).filter((f): f is Chunk => f.type === "chunk");
/** The chunk and everything that it imports before it can run. */
function needs(start: Chunk[], all: Chunk[]) {
  const out = new Set<Chunk>();
  const add = (c: Chunk | undefined) => { if (c && !out.has(c)) { out.add(c); c.imports.forEach((f) => add(all.find((x) => x.fileName === f))); } };
  start.forEach(add);
  return [...out];
}
const holds = (c: Chunk, file: string) => Boolean(c.facadeModuleId?.endsWith(file));

/** Stops the build when the first page grows past the limit. */
export const firstPageLimit = (): Plugin => ({
  name: "first-page-limit",
  apply: "build",
  enforce: "post",
  generateBundle(_, bundle) {
    const all = chunksOf(bundle);
    const page = all.find((c) => holds(c, PAGE)) ?? this.error(`${PAGE} is not a file of its own any more, so its size is unknown.`);
    const files = needs([...all.filter((c) => c.isEntry), page], all).map((c) => ({ name: c.fileName, kb: gzipSync(c.code).length / 1000 }));
    const total = files.reduce((a, f) => a + f.kb, 0);
    const list = files.sort((a, b) => b.kb - a.kb).map((f) => `  ${f.kb.toFixed(1).padStart(5)} KB  ${f.name}`).join("\n");
    if (total > LIMIT) this.error(`The first page needs ${total.toFixed(1)} KB of JavaScript, and the limit is ${LIMIT} KB.\n${list}`);
    this.info(`The first page needs ${total.toFixed(1)} KB of JavaScript. The limit is ${LIMIT} KB.\n${list}`);
  },
});

/**
 * Every address gets the same file, so the browser learns which page it needs only after the main script ran.
 * This small file knows the page's files from the build and asks for them at once.
 * It asks for the fonts early only on a fast connection. On a slow one they would hold up the script, and the page would show later.
 */
export const earlyRoute = (): Plugin => {
  let file = "";
  return {
    name: "early-route",
    apply: "build",
    generateBundle(_, bundle) {
      const all = chunksOf(bundle);
      const main = new Set(needs(all.filter((c) => c.isEntry), all));
      const view = (...names: string[]) => needs(all.filter((c) => names.some((n) => holds(c, `/src/views/${n}.tsx`))), all).filter((c) => !main.has(c)).map((c) => c.fileName);
      const pages = { "": view("home"), chapter: view("home"), lesson: view("lesson"), follow: view("follow"), practice: view("practice"), drills: view("practice"), build: view("practice"), words: view("words"), progress: view("progress"), readiness: view("progress"), check: view("check") };
      const fonts = Object.keys(bundle).filter((f) => /geist-latin-wght-normal/.test(f));
      const source = `(()=>{
const add=(rel,file,more)=>document.head.append(Object.assign(document.createElement("link"),{rel,href:"/"+file},more));
for(const f of ${JSON.stringify(pages)}[location.pathname.split("/")[1]||""]||[])add("modulepreload",f);
if((navigator.connection?.downlink??9)>=5)for(const f of ${JSON.stringify(fonts)})add("preload",f,{as:"font",type:"font/woff2",crossOrigin:""});
})();
`;
      file = this.getFileName(this.emitFile({ type: "asset", name: "early.js", source }));
    },
    transformIndexHtml: {
      order: "post",
      handler: (_, { bundle }) => {
        if (!bundle) return [];
        if (!file) throw new Error("The early-route file must exist before the page is written.");
        return [{ tag: "script", attrs: { src: `/${file}`, async: true }, injectTo: "head" }];
      },
    },
  };
};
