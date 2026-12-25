// Saves the embeddings of the help pages and the plain questions, for the code that readers write.
// Needs Ollama with embeddinggemma. Run: node scripts/build_vectors.mjs
import fs from "node:fs";
import path from "node:path";
const root = path.resolve(import.meta.dirname, "..");
const { pages, questions } = JSON.parse(fs.readFileSync(path.join(root, "src/data/search.json"), "utf8"));
async function embed(input) {
  const res = await fetch("http://127.0.0.1:11434/api/embed", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ model: "embeddinggemma", input }), signal: AbortSignal.timeout(90_000) });
  if (!res.ok) throw new Error(`embed failed: ${res.status}`);
  return (await res.json()).embeddings;
}
const plain = questions.filter((q) => q.kind === "plain");
// Three decimals keep the file small. The test next to the data checks that the scores stay the same.
const round = (v) => v.map((x) => +x.toFixed(3));
const p = await embed(pages.map((x) => `title: ${x.title} | text: ${x.body.replace(/^## /gm, "")}`));
const q = await embed(plain.map((x) => `task: search result | query: ${x.question}`));
fs.mkdirSync(path.join(root, "public/data"), { recursive: true });
fs.writeFileSync(path.join(root, "public/data/vectors.json"), `${JSON.stringify({ pages: Object.fromEntries(pages.map((x, i) => [x.title, round(p[i])])), questions: Object.fromEntries(plain.map((x, i) => [x.question, round(q[i])])) })}\n`);
