// Walks a graph of the real help pieces greedily and saves what it finds. Also saves the data for the code that readers write.
// Needs Ollama with embeddinggemma. The size of the index file needs a run of measure_index.py before. Run: node scripts/measure_scale_walk.mjs
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
const root = path.resolve(import.meta.dirname, "..");
const { pages, sets } = JSON.parse(fs.readFileSync(path.join(root, "src/data/search.json"), "utf8"));
const { chunks, sims } = sets.section;
const title = Object.fromEntries(pages.map((p) => [p.id, p.title]));
const res = await fetch("http://127.0.0.1:11434/api/embed", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ model: "embeddinggemma", input: chunks.map((c) => `title: ${title[c.page]} | text: ${c.head ? c.head + ". " : ""}${c.text}`) }), signal: AbortSignal.timeout(90_000) });
if (!res.ok) throw new Error(`embed failed: ${res.status}`);
const vectors = (await res.json()).embeddings;
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const unit = vectors.map((v) => { const n = Math.sqrt(dot(v, v)); return v.map((x) => x / n); });
const alike = unit.map((a) => unit.map((b) => dot(a, b)));
const N = chunks.length, all = chunks.map((_, i) => i);
const near = all.map((i) => all.filter((j) => j !== i).sort((a, b) => alike[i][b] - alike[i][a]));

/** Each piece links to up to `m` others, and each link goes both ways. With `rule`, a link is kept only if the other piece is closer to this one than to every piece already kept. */
function graph(m, rule) {
  const out = all.map(() => new Set());
  for (const i of all) {
    const kept = [];
    for (const j of near[i]) {
      if (kept.length === m) break;
      if (!rule || kept.every((k) => alike[i][j] > alike[j][k])) kept.push(j);
    }
    for (const j of kept) { out[i].add(j); out[j].add(i); }
  }
  return out;
}
/** A list of the best `room` pieces so far. With room for one, this is the greedy walk. */
function search(links, score, start, room) {
  const seen = new Set([start]), done = new Set();
  let list = [start], at;
  while ((at = list.find((i) => !done.has(i))) !== undefined) {
    done.add(at);
    const fresh = [...links[at]].filter((n) => !seen.has(n));
    fresh.forEach((n) => seen.add(n));
    list = [...list, ...fresh].sort((a, b) => score[b] - score[a] || a - b).slice(0, room);
  }
  return { end: list[0], compared: seen.size };
}
/** Every question from every piece as the start. */
function measure(m, room, rule) {
  const links = graph(m, rule);
  let found = 0, compared = 0;
  for (const score of sims) {
    const best = score.indexOf(Math.max(...score));
    for (const start of all) {
      const r = search(links, score, start, room);
      found += r.end === best ? 1 : 0;
      compared += r.compared;
    }
  }
  const walks = sims.length * N;
  return { links: m, room, rule, walks, found: +(found / walks).toFixed(4), compared: +(compared / walks).toFixed(1), meanLinks: +(links.reduce((s, l) => s + l.size, 0) / N).toFixed(1) };
}
const lists = all.filter((i) => chunks[i].page.startsWith("errors-"));
const inside = lists.flatMap((i) => near[i].slice(0, 4).map((j) => lists.includes(j)));
const two = graph(4, false);
const crossing = all.filter((i) => !lists.includes(i)).flatMap((i) => [...two[i]].filter((j) => lists.includes(j)));
// Walks that start in one of these lists, for a question whose closest piece is not one of them.
const four = graph(4, false), trap = { walks: 0, end: 0 };
for (const score of sims) {
  if (lists.includes(score.indexOf(Math.max(...score)))) continue;
  for (const start of lists) { trap.walks += 1; trap.end += lists.includes(search(four, score, start, 1).end) ? 1 : 0; }
}
const file = path.join(os.homedir(), ".cache/plainly-measure/hnsw-200000.faiss");
/** A flat map: points move until their distances follow 1 minus the score, as well as two directions allow. */
function flat() {
  let seed = 7;
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  let points = all.map(() => [random(), random()]);
  const want = alike.map((row) => row.map((x) => Math.max(0.08, 1 - x)));
  for (let round = 0; round < 600; round++) {
    points = points.map((p, i) => {
      let x = 0, y = 0, sum = 0;
      for (const j of all) {
        if (i === j) continue;
        const d = want[i][j], w = 1 / (d * d), far = Math.hypot(p[0] - points[j][0], p[1] - points[j][1]) || 1e-9;
        x += w * (points[j][0] + (d * (p[0] - points[j][0])) / far);
        y += w * (points[j][1] + (d * (p[1] - points[j][1])) / far);
        sum += w;
      }
      return [x / sum, y / sum];
    });
  }
  // Turn the map so that its longest side lies flat, then scale it into a box.
  const mid = [0, 1].map((k) => points.reduce((a, p) => a + p[k], 0) / N);
  const c = points.map((p) => [p[0] - mid[0], p[1] - mid[1]]);
  const turn = 0.5 * Math.atan2(2 * c.reduce((a, p) => a + p[0] * p[1], 0), c.reduce((a, p) => a + p[0] * p[0] - p[1] * p[1], 0));
  const t = c.map(([x, y]) => [x * Math.cos(turn) + y * Math.sin(turn), y * Math.cos(turn) - x * Math.sin(turn)]);
  const lo = [0, 1].map((k) => Math.min(...t.map((p) => p[k]))), hi = [0, 1].map((k) => Math.max(...t.map((p) => p[k])));
  const q = t.map((p) => [100 * ((p[0] - lo[0]) / (hi[0] - lo[0])), 70 * ((p[1] - lo[1]) / (hi[1] - lo[1]))]);
  // Very alike pieces would lie on each other, so close points move apart a little.
  for (let round = 0; round < 200; round++)
    for (const i of all)
      for (const j of all.slice(i + 1)) {
        const dx = q[j][0] - q[i][0], dy = q[j][1] - q[i][1], far = Math.hypot(dx, dy) || 1e-9;
        if (far >= 5) continue;
        const push = (5 - far) / 2 / far;
        q[i] = [q[i][0] - dx * push, q[i][1] - dy * push];
        q[j] = [q[j][0] + dx * push, q[j][1] + dy * push];
      }
  return q.map((p) => p.map((v) => +v.toFixed(1)));
}
const out = {
  pieces: N, questions: sims.length, map: flat(),
  walk: [2, 3, 4, 6, 8].map((m) => measure(m, 1, false)),
  room: [false, true].flatMap((rule) => [1, 3, 6, 10].map((room) => measure(4, room, rule))),
  lists: { pieces: lists.length, links: inside.length, inside: inside.filter(Boolean).length, fromOutside: crossing.length, ...trap },
  // 1,024 numbers for each piece and 16 links, as measure_index.py built it.
  file: { pieces: 200_000, numbers: 1024, links: 16, bytes: fs.statSync(file).size },
};
fs.writeFileSync(path.join(root, "src/data/scale-walk.json"), `${JSON.stringify(out, null, 1).replace(/\[\s+(-?[\d.]+),\s+(-?[\d.]+)\s+\]/g, "[$1, $2]")}\n`);
fs.writeFileSync(path.join(root, "public/data/scale_walk.json"), `${JSON.stringify({ scores: sims, near })}\n`);
console.log({ ...out, map: out.map.length });
