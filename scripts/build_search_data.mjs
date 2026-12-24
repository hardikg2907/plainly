// Embeds the help centre with a local model and saves the real search results the lessons use.
// Needs Ollama with embeddinggemma. Run: node scripts/build_search_data.mjs
import fs from "node:fs";
import path from "node:path";
const root = path.resolve(import.meta.dirname, "..");
const dir = path.join(root, "public/takehome/help-centre");
const questions = JSON.parse(fs.readFileSync(path.join(root, "public/takehome/questions.json"), "utf8"));
const must = JSON.parse(fs.readFileSync(path.join(root, "src/data/must.json"), "utf8"));
const pages = fs.readdirSync(dir).sort().map((f) => {
  const raw = fs.readFileSync(path.join(dir, f), "utf8");
  const [head, ...rest] = raw.split("\n");
  return { id: f.replace(/\.md$/, ""), title: head.replace(/^# /, ""), body: rest.join("\n").trim() };
});
const words = (s) => s.split(/\s+/).filter(Boolean);
function chunk(kind) {
  const out = [];
  for (const p of pages) {
    if (kind === "page") out.push({ page: p.id, text: p.body.replace(/^## /gm, "") });
    else if (kind === "section")
      if (!p.body.startsWith("## ")) out.push({ page: p.id, text: p.body });
      else for (const s of p.body.split(/^## /m).filter((x) => x.trim())) {
        const [h, ...b] = s.split("\n");
        out.push({ page: p.id, head: h.trim(), text: b.join(" ").trim() });
      }
    else {
      const w = words(p.body.replace(/^## /gm, ""));
      for (let i = 0; i < w.length; i += 12) out.push({ page: p.id, text: w.slice(i, i + 12).join(" ") });
    }
  }
  return out;
}
async function embed(input) {
  const res = await fetch("http://127.0.0.1:11434/api/embed", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ model: "embeddinggemma", input }), signal: AbortSignal.timeout(90_000) });
  if (!res.ok) throw new Error(`embed failed: ${res.status}`);
  return (await res.json()).embeddings;
}
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const norm = (a) => Math.sqrt(dot(a, a));
const cos = (a, b) => dot(a, b) / (norm(a) * norm(b));
const title = Object.fromEntries(pages.map((p) => [p.id, p.title]));
const qv = await embed(questions.map((q) => `task: search result | query: ${q.question}`));
const sets = {};
for (const kind of ["page", "section", "tiny"]) {
  const chunks = chunk(kind);
  const text = (c) => (kind === "tiny" ? `title: none | text: ${c.text}` : `title: ${title[c.page]} | text: ${c.head ? c.head + ". " : ""}${c.text}`);
  const cv = [];
  for (let i = 0; i < chunks.length; i += 64) cv.push(...(await embed(chunks.slice(i, i + 64).map(text))));
  sets[kind] = { chunks, sims: qv.map((q) => cv.map((c) => +cos(q, c).toFixed(4))), cv };
}
// One long text from all normal pages, to see what happens to the score when a piece has many topics.
const normal = pages.filter((p) => !p.id.startsWith("errors-"));
const [whole] = await embed([`title: Deskly handbook | text: ${normal.map((p) => `${p.title}\n${p.body.replace(/^## /gm, "")}`).join("\n\n")}`]);
const joined = qv.map((q) => +cos(q, whole).toFixed(4));
// A flat map of the normal pages and questions. It moves points until map distance follows real similarity.
const pageIdx = pages.map((p, i) => i).filter((i) => !pages[i].id.startsWith("errors-"));
const qIdx = questions.map((q, i) => i).filter((i) => questions[i].kind === "plain");
const nP = pageIdx.length;
const vec = [...pageIdx.map((i) => sets.page.cv[i]), ...qIdx.map((i) => qv[i])];
const scale = (rows) => { const lo = Math.min(...rows), hi = Math.max(...rows); return (s) => 0.12 + 0.88 * (1 - (s - lo) / (hi - lo)); };
const dd = [];
for (let i = 0; i < nP; i++) for (let j = i + 1; j < nP; j++) dd.push([i, j, cos(vec[i], vec[j])]);
const toD = scale(dd.map((x) => x[2]));
const pairs = dd.map(([i, j, s]) => [i, j, toD(s)]);
for (let q = nP; q < vec.length; q++) {
  const sims = pageIdx.map((_, j) => cos(vec[q], vec[j]));
  const f = scale(sims);
  sims.forEach((s, j) => pairs.push([q, j, f(s)]));
}
let pos = vec.map((_, i) => [Math.cos(i * 2.4) * (0.2 + i * 0.02), Math.sin(i * 2.4) * (0.2 + i * 0.02)]);
for (let step = 0; step < 4000; step++) {
  const lr = 0.05 * (1 - step / 4000);
  for (const [i, j, d] of pairs) {
    const dx = pos[i][0] - pos[j][0], dy = pos[i][1] - pos[j][1];
    const now = Math.hypot(dx, dy) || 1e-6;
    const g = (lr * (now - d)) / (d * d) / now / 4;
    const m = Math.max(-0.05, Math.min(0.05, g));
    pos[i][0] -= dx * m; pos[i][1] -= dy * m; pos[j][0] += dx * m; pos[j][1] += dy * m;
  }
}
const fit = [0, 1].map((k) => { const v = pos.map((p) => p[k]); const lo = Math.min(...v), hi = Math.max(...v); return (x) => +((x - lo) / (hi - lo)).toFixed(3); });
const map = { pages: Object.fromEntries(pageIdx.map((p, i) => [pages[p].id, pos[i].map((x, k) => fit[k](x))])), questions: Object.fromEntries(qIdx.map((q, i) => [questions[q].id, pos[nP + i].map((x, k) => fit[k](x))])) };
let agree = 0;
qIdx.forEach((q) => {
  const [x, y] = map.questions[questions[q].id];
  const near = Object.entries(map.pages).sort((a, b) => Math.hypot(a[1][0] - x, a[1][1] - y) - Math.hypot(b[1][0] - x, b[1][1] - y))[0][0];
  const real = pageIdx.map((p) => [pages[p].id, cos(qv[q], sets.page.cv[p])]).sort((a, b) => b[1] - a[1])[0][0];
  if (near === real) agree++;
});
console.log(`map: closest page matches the real closest page for ${agree} of ${qIdx.length} questions`);
fs.writeFileSync(path.join(root, "src/data/search.json"), JSON.stringify({
  model: "embeddinggemma", pages: pages.map(({ id, title, body }) => ({ id, title, body })),
  questions: questions.map((q, i) => ({ ...q, must: must[i] })),
  sets: Object.fromEntries(Object.entries(sets).map(([k, { chunks, sims }]) => [k, { chunks, sims }])),
  map, joined,
}));
console.log(Object.entries(sets).map(([k, s]) => `${k}: ${s.chunks.length} chunks`).join(", "));
