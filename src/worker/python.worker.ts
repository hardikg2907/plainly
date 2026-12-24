/// <reference lib="webworker" />
import type { PyodideInterface } from "pyodide";
import runner from "./run.py?raw";
import type { Ask, Reply } from "./types";

const scope = self as unknown as DedicatedWorkerGlobalScope;
const say = (reply: Reply) => scope.postMessage(reply);

async function start() {
  const indexURL = `${scope.location.origin}/pyodide/`;
  // Python is copied to the site as it is, so the bundler must not follow this import.
  const { loadPyodide } = (await import(/* @vite-ignore */ `${indexURL}pyodide.mjs`)) as { loadPyodide: (o: { indexURL: string }) => Promise<PyodideInterface> };
  const python = await loadPyodide({ indexURL });
  python.runPython(runner);
  return python.globals.get("run") as (code: string, tests: string) => string;
}

const run = start();
run.then(() => say({ t: "ready" }), () => say({ t: "failed" }));

scope.addEventListener("message", (e: MessageEvent<Ask>) => {
  const { id, code, tests } = e.data;
  run.then((go) => say({ t: "done", id, result: JSON.parse(go(code, tests)) })).catch(() => say({ t: "crashed", id }));
});
