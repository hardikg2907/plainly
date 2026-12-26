// Codes typed in other ways, plain questions in other words, and keyword search by plain counting.
// It uses the search code of the lessons. Needs Ollama with embeddinggemma. Run: node scripts/measure_hybrid.mjs
import fs from "node:fs";
import path from "node:path";
import { runnerImport } from "vite";
const root = path.resolve(import.meta.dirname, "..");
const { module: s } = await runnerImport(path.join(root, "src/lib/search.ts"), { configFile: false, logLevel: "error" });
const { data, keywords, placeOf, titleOf, tokens } = s;
const { chunks } = data.sets.section;
const textOf = (c) => `${titleOf[c.page]} ${c.head ?? ""} ${c.text}`;

async function embed(input) {
  const res = await fetch("http://127.0.0.1:11434/api/embed", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ model: "embeddinggemma", input }), signal: AbortSignal.timeout(300_000) });
  if (!res.ok) throw new Error(`embed failed: ${res.status}`);
  return (await res.json()).embeddings;
}
const dot = (a, b) => a.reduce((sum, x, i) => sum + x * b[i], 0), cos = (a, b) => dot(a, b) / Math.sqrt(dot(a, a) * dot(b, b));

// The same order and the same cut at 20 pages as in search.ts.
function bestPages(scores) {
  const pages = scores.map((x, i) => [i, x]).filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1]).map(([i]) => chunks[i].page);
  return [...new Set(pages)].slice(0, 20);
}
function join(a, b) {
  const points = new Map();
  for (const list of [a, b]) list.forEach((page, i) => points.set(page, (points.get(page) ?? 0) + 1 / (61 + i)));
  return [...points].sort((x, y) => y[1] - x[1]).map(([page]) => page);
}
const place = (list, page) => list.indexOf(page) + 1;

/** BM25 over our own list of words, for the cut that splits codes. With the site's words it gives the site's lists. */
function index(docs) {
  const average = docs.reduce((a, d) => a + d.length, 0) / docs.length;
  return (words) => docs.map((d) => [...new Set(words)].reduce((sum, t) => {
    const f = d.filter((x) => x === t).length, df = docs.filter((x) => x.includes(t)).length;
    return f ? sum + (Math.log(1 + (docs.length - df + 0.5) / (df + 0.5)) * f * 2.2) / (f + 1.2 * (0.25 + (0.75 * d.length) / average)) : sum;
  }, 0));
}
const cut = (text) => tokens(text.replace(/\b(E|SKU|RX)[- ]?(\d+)\b/gi, "$1 $2"));
const asIs = index(chunks.map((c) => tokens(textOf(c)))), split = index(chunks.map((c) => cut(textOf(c))));
for (const q of data.questions) if (String(bestPages(asIs(tokens(q.question)))) !== String(bestPages(keywords().score(q.question)))) throw new Error(`not the site's list: ${q.question}`);

const codes = data.questions.filter((q) => q.kind === "code");
const WAYS = { written: (c) => c, joined: (c) => c.replace("-", ""), spaced: (c) => c.replace("-", " "), word: (c) => `error ${c.slice(2)}`, small: (c) => c.toLowerCase() };
const asked = Object.entries(WAYS).flatMap(([way, f]) => codes.map((q) => ({ way, question: q.question.replace(/E-\d+/, f), page: q.page })));
for (const q of data.questions.filter((q) => /SKU-\d+|RX-7/.test(q.question)))
  asked.push({ way: "product", question: q.question, page: q.page }, { way: "productJoined", question: q.question.replace(/(SKU|RX)-/, "$1"), page: q.page });

// One new wording for each plain question, written before any score was seen.
const OTHER = ["My package has not arrived yet", "I want a refund, is that possible?", "Why do I have to sign in again and again?", "Can I split the price into smaller amounts?", "What is the return window for opened earbuds?", "The light broke after twelve months", "I ordered by mistake, how do I stop it?", "What do you charge to send a cheap order?", "Is Nepal on your delivery list?", "What is the maximum weight of a package?", "Is it too late to edit my RX-7 purchase?", "Do you still have item SKU-4471?", "When is SKU-4417 back?", "Can I buy lamp 4741 right now?"];
const plain = data.questions.map((q, i) => ({ q, i })).filter((x) => x.q.kind === "plain");
if (plain.length !== OTHER.length) throw new Error("one wording for each plain question");

const pieces = await embed(chunks.map((c) => `title: ${titleOf[c.page]} | text: ${c.head ? `${c.head}. ` : ""}${c.text}`));
const vectors = await embed([...asked.map((a) => a.question), ...OTHER].map((q) => `task: search result | query: ${q}`));
const nearest = (v) => bestPages(pieces.map((p) => cos(v, p)));

const typed = asked.map((a, i) => {
  const meaning = nearest(vectors[i]), keyword = bestPages(asIs(tokens(a.question))), repaired = bestPages(split(cut(a.question)));
  return { ...a, meaning: place(meaning, a.page), keyword: place(keyword, a.page), joined: place(join(meaning, keyword), a.page), splitKeyword: place(repaired, a.page), splitJoined: place(join(meaning, repaired), a.page) };
});
const other = plain.map(({ q, i }, n) => {
  const meaning = nearest(vectors[asked.length + n]), keyword = bestPages(keywords().score(OTHER[n]));
  return { question: OTHER[n], old: placeOf("position", i), joined: place(join(meaning, keyword), q.page), meaning: place(meaning, q.page), keyword: place(keyword, q.page) };
});
// The older way: a piece gets one point for each time that a word of the question stands in it.
const docs = chunks.map((c) => tokens(textOf(c)));
const counted = data.questions.map((q) => place(bestPages(docs.map((d) => tokens(q.question).filter((t, i, all) => all.indexOf(t) === i).reduce((sum, t) => sum + d.filter((x) => x === t).length, 0))), q.page));

fs.writeFileSync(path.join(root, "src/data/hybrid-typed.json"), `${JSON.stringify({ model: "embeddinggemma", day: new Date().toISOString().slice(0, 10), typed, other, counted }, null, 1)}\n`);
// The words of each piece, for the reader's own search.
const named = Object.fromEntries(chunks.map((c, i) => [c.head ? `${titleOf[c.page]}, ${c.head}` : titleOf[c.page], docs[i]]));
if (Object.keys(named).length !== chunks.length) throw new Error("two pieces have one name");
fs.writeFileSync(path.join(root, "public/data/hybrid_chunks.json"), `${JSON.stringify(named)}\n`);

const top = (p) => p > 0 && p <= 3;
for (const way of [...Object.keys(WAYS), "product", "productJoined"]) {
  const rows = typed.filter((r) => r.way === way);
  console.log(way.padEnd(14), ["meaning", "keyword", "joined", "splitKeyword", "splitJoined"].map((m) => `${m} ${rows.filter((r) => top(r[m])).length}/${rows.length}`).join("  "));
}
console.log("other wording", ["old", "joined", "meaning", "keyword"].map((m) => `${m} ${other.filter((r) => top(r[m])).length}`).join("  "));
console.log("counting words", counted.filter(top).length, "of", counted.length);
