// Writes the best 20 pages of the joined list for each question, for scripts/measure_reranker.py.
// It uses the search code of the lessons, so both measure the same list. Run: node scripts/joined_lists.mjs
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { runnerImport } from "vite";
const root = path.resolve(import.meta.dirname, "..");
const { module: s } = await runnerImport(path.join(root, "src/lib/search.ts"), { configFile: false, logLevel: "error" });
const { data, rank, titleOf } = s;
const out = data.questions.map((q, i) => ({
  question: q.question, kind: q.kind, right: q.page, vector: rank("meaning", i).map((h) => h.page),
  pages: rank("position", i).slice(0, 20).map((h) => {
    const c = data.sets.section.chunks[h.piece];
    return { page: h.page, piece: `${titleOf[h.page]}. ${c.head ? `${c.head}. ` : ""}${c.text}`, whole: `${titleOf[h.page]}. ${data.pages.find((p) => p.id === h.page).body.replace(/^## /gm, "")}` };
  }),
}));
const dir = path.join(os.homedir(), ".cache/plainly-measure");
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(path.join(dir, "joined.json"), JSON.stringify(out));
console.log(`${out.length} questions. The right page is in the best 20 for ${out.filter((q) => q.pages.some((p) => p.page === q.right)).length}.`);
