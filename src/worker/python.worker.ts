/// <reference lib="webworker" />
import type { PyodideInterface } from "pyodide";
import runner from "./run.py?raw";
import type { Ask, Fault, Reply, Setup } from "./types";

const scope = self as unknown as DedicatedWorkerGlobalScope;
const say = (reply: Reply) => scope.postMessage(reply);
/** Turns any failure into its place, so the page can say whose fault it is. */
const or = <T>(work: Promise<T>, fault: Fault) => work.catch(() => { throw fault; });

async function load() {
  const indexURL = `${scope.location.origin}/pyodide/`;
  // Python is copied to the site as it is, so the bundler must not follow this import.
  const { loadPyodide } = (await import(/* @vite-ignore */ `${indexURL}pyodide.mjs`)) as { loadPyodide: (o: { indexURL: string }) => Promise<PyodideInterface> };
  const python = await loadPyodide({ indexURL });
  python.runPython(runner);
  return python;
}
async function read(name: string) {
  const file = await fetch(`${scope.location.origin}/data/${name}.json`);
  if (!file.ok) throw new Error(`${name}: ${file.status}`);
  const text = await file.text();
  // A server can answer with a page instead of the file.
  JSON.parse(text);
  return [name, text] as const;
}
async function start({ given = "", data = [] }: Setup) {
  const [python, files] = await Promise.all([or(load(), "python"), or(Promise.all(data.map(read)), "data")]);
  const prepare = python.globals.get("prepare") as (given: string, data: string) => void;
  await or((async () => prepare(given, JSON.stringify(Object.fromEntries(files))))(), "given");
  return python.globals.get("run") as (code: string, tests: string) => string;
}

let ready: ReturnType<typeof start>;
scope.addEventListener("message", (e: MessageEvent<Ask>) => {
  const m = e.data;
  if (m.t === "setup") {
    ready = start(m);
    ready.then(() => say({ t: "ready" }), (fault: Fault) => say({ t: "failed", fault }));
  } else ready.then((run) => say({ t: "done", id: m.id, result: JSON.parse(run(m.code, m.tests)) })).catch(() => say({ t: "crashed", id: m.id }));
});
