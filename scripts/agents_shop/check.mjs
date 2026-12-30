// Runs check.py on the Pyodide of the repo. It only reads there.
import { fileURLToPath, pathToFileURL } from "node:url";
const repo = process.argv[2] ?? fileURLToPath(new URL("../..", import.meta.url)).replace(/\/$/, "");
const { loadPyodide } = await import(pathToFileURL(`${repo}/node_modules/pyodide/pyodide.mjs`).href);
const python = await loadPyodide();
python.mountNodeFS("/world", import.meta.dirname);
python.mountNodeFS("/public", `${repo}/public`);
python.runPython(`import sys; sys.dont_write_bytecode = True; sys.path.insert(0, "/world"); sys.argv = ["check.py", "/"]`);
let code = 0;
try { python.runPython("import check"); } catch (e) { code = /SystemExit: 0/.test(String(e)) ? 0 : 1; if (code) console.log(String(e).slice(-1500)); }
process.exit(code);
