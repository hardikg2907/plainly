// The place of each right page, for the lesson about measuring and for the code that readers write.
// It uses the search code of the lessons and the saved codes typed in other ways.
// Run: node scripts/measure_measure.mjs, and then python3 scripts/measure_measure.py
import fs from "node:fs";
import path from "node:path";
import { runnerImport } from "vite";
const root = path.resolve(import.meta.dirname, "..");
const { module: s } = await runnerImport(path.join(root, "src/lib/search.ts"), { configFile: false, logLevel: "error" });
const typed = JSON.parse(fs.readFileSync(path.join(root, "src/data/hybrid-typed.json"), "utf8")).typed;

const places = (method) => s.data.questions.map((_, i) => s.placeOf(method, i));
const codes = (way) => typed.filter((r) => r.way === way).map((r) => r.joined);
const plain = places("position").filter((_, i) => s.data.questions[i].kind === "plain");
const saved = { plain, vector: places("meaning"), joined: places("position"), codes: codes("written"), codes_typed: codes("joined") };
fs.writeFileSync(path.join(root, "public/data/measure_places.json"), `${JSON.stringify(saved)}\n`);
for (const [name, list] of Object.entries(saved)) console.log(name.padEnd(12), `${list.filter((p) => p > 0 && p <= 3).length}/${list.length}`);
