// Prints the measurements behind docs/SOURCES.md, and writes the cuts by number of words to src/data/chunk-cuts.json.
// Needs Ollama with embeddinggemma. Run: node scripts/check_claims.mjs
import fs from "node:fs";
const data = JSON.parse(fs.readFileSync(new URL("../src/data/search.json", import.meta.url), "utf8"));
const titles = Object.fromEntries(data.pages.map((p) => [p.id, p.title]));
const plain = data.questions.filter((q) => q.kind === "plain");
const words = (s) => s.split(/\s+/).filter(Boolean);
const flat = (p) => p.body.replace(/^## /gm, "");

async function embed(input) {
  const out = [];
  for (let i = 0; i < input.length; i += 64) {
    const res = await fetch("http://127.0.0.1:11434/api/embed", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ model: "embeddinggemma", input: input.slice(i, i + 64) }), signal: AbortSignal.timeout(90_000) });
    if (!res.ok) throw new Error(`embed failed: ${res.status}`);
    out.push(...(await res.json()).embeddings);
  }
  return out;
}
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const cos = (a, b) => dot(a, b) / Math.sqrt(dot(a, a) * dot(b, b));

// How alike are the pages? The error lists against each other, and the normal pages against each other.
const pages = await embed(data.pages.map((p) => `title: ${p.title} | text: ${flat(p)}`));
for (const errors of [true, false]) {
  const group = pages.filter((_, i) => data.pages[i].id.startsWith("errors-") === errors), all = [];
  group.forEach((a, i) => group.slice(i + 1).forEach((b) => all.push(cos(a, b))));
  all.sort((a, b) => a - b);
  console.log(`${errors ? "error lists" : "normal pages"}: likeness of two pages, lowest ${all[0].toFixed(2)}, middle ${all[all.length >> 1].toFixed(2)}, highest ${all.at(-1).toFixed(2)}`);
}

// Which part of the gain comes from the cut, and which from the title on the piece?
const asked = await embed(plain.map((q) => `task: search result | query: ${q.question}`));
const every = (n) => data.pages.flatMap((p) => { const w = words(flat(p)), out = []; for (let i = 0; i < w.length; i += n) out.push({ page: p.id, text: w.slice(i, i + n).join(" ") }); return out; });
const cuts = [];
for (const [name, pieces] of [["12 words", every(12)], ["24 words", every(24)], ["48 words", every(48)], ["sections", data.sets.section.chunks]])
  for (const title of [false, true]) {
    const vectors = await embed(pieces.map((c) => (title ? `title: ${titles[c.page]} | text: ${c.head ? `${c.head}. ` : ""}${c.text}` : `title: none | text: ${c.text}`)));
    const found = plain.filter((q, i) => {
      const text = vectors.map((v, j) => [cos(asked[i], v), j]).sort((a, b) => b[0] - a[0]).slice(0, 3).map(([, j]) => pieces[j].text).join(" ");
      return q.must.some((m) => text.includes(m));
    }).length;
    cuts.push({ cut: name, title, found });
    console.log(`${name}, ${title ? "with" : "without"} the title: ${found} of ${plain.length} answers found`);
  }
fs.writeFileSync(new URL("../src/data/chunk-cuts.json", import.meta.url), `${JSON.stringify({ model: "embeddinggemma", questions: plain.length, cuts }, null, 1)}\n`);
