// Records what a small local model really writes: likely next words, and many answers to the same question.
// Needs Ollama with qwen3.5:2b and embeddinggemma. Run: node scripts/record_model.mjs
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
const root = path.resolve(import.meta.dirname, "..");
const page = (id) => fs.readFileSync(path.join(root, "public/takehome/help-centre", `${id}.md`), "utf8");
const MODEL = "qwen3.5:2b", RUNS = 50;

let free = 4;
const waiting = [];
async function call(route, body) {
  if (free) free--;
  else await new Promise((go) => waiting.push(go));
  try {
    const r = await fetch(`http://127.0.0.1:11434/api/${route}`, { method: "POST", signal: AbortSignal.timeout(180_000), headers: { "content-type": "application/json" }, body: JSON.stringify({ model: MODEL, stream: false, ...body }) });
    if (!r.ok) throw new Error(`${route} failed: ${r.status}`);
    return await r.json();
  } finally {
    const next = waiting.shift();
    if (next) next(); else free++;
  }
}
const pct = (logprob) => 100 * Math.exp(logprob);
const round = (x) => (x < 1 ? +x.toFixed(1) : Math.round(x));
async function top(prompt) {
  const r = await call("generate", { raw: true, prompt, logprobs: true, top_logprobs: 20, options: { temperature: 0, num_predict: 1 } });
  return r.logprobs[0].top_logprobs.map((t) => ({ w: t.token, p: pct(t.logprob) }));
}
const words = async (prompt) => (await top(prompt)).filter((t) => /^ [A-Za-z]+$/.test(t.w)).map((t) => ({ w: t.w.trim(), p: round(t.p) }));
/** The model writes "3-5 days" sign by sign, so the chance of the whole text is a product. */
async function spans(prompt) {
  const out = [];
  const space = (await top(prompt)).find((t) => t.w === " ");
  const grow = async (text, p) => {
    await Promise.all((await top(`${prompt} ${text}`)).map(async (t) => {
      const q = (p * t.p) / 100;
      if (q < 0.7) return;
      if (/^[\d-]$/.test(t.w) && text.length < 4) await grow(text + t.w, q);
      else if (text && /^ (hours|days|weeks)$/.test(t.w)) out.push({ w: `${text}${t.w}`, p: round(q) });
      else if (text && t.w === " business") out.push({ w: `${text} business days`, p: round(q) });
    }));
  };
  await grow("", space.p);
  return out.sort((a, b) => b.p - a.p);
}
async function many(ask, read) {
  const texts = await Promise.all(Array.from({ length: RUNS }, (_, i) => ask({ temperature: 1, seed: i + 1 })));
  const counts = {};
  for (const [i, t] of texts.entries()) { const k = read(t, i, texts); counts[k] = (counts[k] ?? 0) + 1; }
  return { counts: Object.fromEntries(Object.entries(counts).sort((a, b) => b[1] - a[1])), texts };
}
const chat = (messages, more = {}) => async (options) => (await call("chat", { think: false, options: { num_predict: 90, ...options, ...more }, messages })).message.content.trim();
const user = (content) => ({ role: "user", content });
const system = (content) => ({ role: "system", content });

const start = "Thank you for your order. Your lamp will";
const promise = `${start} be shipped within`;
/** The longest time that the answer allows, in groups. */
const span = (t) => {
  const m = t.match(/(\d+)\D{0,14}?(hour|day|week)/i), last = t.match(/^\D*\d+\s*(?:-|–|to)\s*(\d+)/);
  if (!m) return "other";
  const unit = t.match(/hour|day|week/i)[0].toLowerCase();
  const n = Number(last?.[1] ?? m[1]) * { hour: 1 / 24, day: 1, week: 7 }[unit];
  return n <= 1 ? "1 day" : n <= 3 ? "2 or 3 days" : n <= 5 ? "4 or 5 days" : n <= 7 ? "6 or 7 days" : "longer";
};
const cont = (options) => call("generate", { raw: true, prompt: promise, options: { num_predict: 12, ...options } }).then((r) => r.response);

const q = "I opened the earbuds. How many days do I have to return them?";
const base = "You are the support assistant of Deskly, a shop for desk gear. Answer in one short sentence.";
const rule = " Use only the page below. If the page does not answer the question, say that you don't know.";
const NUMBERS = { one: 1, two: 2, seven: 7 };
const days = (t) => { const m = t.match(/\b(\d+|one|two|seven)[ -](?:\w+ )?(day|month|year)/i); return m ? `${NUMBERS[m[1].toLowerCase()] ?? m[1]} ${m[2].toLowerCase()}s` : "no number"; };
/**
 * The guarantee page names two years, so a pattern can't tell a return time from the length of the guarantee.
 * So the answers were read one by one. The key is the seed, and an answer that is not listed names no time for a return.
 */
const READ = {
  wrong: { print: "e9c50277427e2cae", times: { 3: "14 days", 4: "7 days", 9: "2 years", 10: "2 years", 12: "60 days", 13: "30 days", 16: "2 years", 17: "2 years", 20: "30 days", 21: "15 days", 22: "14 days", 24: "14 days", 25: "2 years", 30: "7 days", 32: "14 days", 33: "2 months", 35: "14 days", 36: "28 days", 40: "14 days", 41: "1 years", 42: "30 days", 43: "14 days", 44: "14 days" } },
  wrongRule: { print: "c2db7ddfeb4a9955", times: { 5: "1 years", 6: "30 days", 8: "14 days", 17: "2 years", 23: "2 years", 28: "30 days", 38: "2 years", 45: "14 days", 46: "14 days", 49: "2 years", 50: "2 years" } },
};
const byReading = (job) => (_, i, texts) => {
  if (createHash("sha256").update(JSON.stringify(texts)).digest("hex").slice(0, 16) !== READ[job].print) throw new Error(`The answers of "${job}" changed. Read them again and update READ.`);
  return READ[job].times[i + 1] ?? "no number";
};
const withPage = (id, r = " Use the page below.") => [system(`${base}${r}\n\n${page(id)}`), user(q)];
const lamp = "Which lamp did I order?";
const hasBrass = (t) => (/brass/i.test(t) ? "brass" : "other");

const jobs = {
  next: (async () => [
    { text: start, words: await words(start), take: "be" },
    { text: `${start} be`, words: await words(`${start} be`), take: "shipped" },
    { text: `${start} be shipped`, words: await words(`${start} be shipped`), take: "within" },
    { text: promise, words: await spans(promise), take: "24 hours" },
  ])(),
  card: words("You can pay by credit"),
  ship: many(cont, span),
  shipZero: many((o) => cont({ ...o, temperature: 0 }), span),
  capital: many(chat([user("What is the capital of Nepal? Answer with one word.")]), (t) => t.replace(/\W/g, "")),
  year: many(chat([user("In which year did the online shop Deskly open? Answer with the year only.")]), (t) => t.match(/\b(19|20)\d\d\b/)?.[0] ?? "no year"),
  lampAlone: many(chat([system(base), user(lamp)]), hasBrass),
  lampAgain: many(chat([system(base), user("I ordered the brass lamp."), { role: "assistant", content: "Thank you for your order." }, user(lamp)]), hasBrass),
  none: many(chat([system(base), user(q)]), days),
  page: many(chat(withPage("refund-policy")), days),
  wrong: many(chat(withPage("warranty")), byReading("wrong")),
  wrongRule: many(chat(withPage("warranty", rule)), byReading("wrongRule")),
  pageRule: many(chat(withPage("refund-policy", rule)), days),
  tokens: call("generate", { raw: true, prompt: "Say it again.\n\nI opened the earbuds.\nI opened the earbuds.\nI opened the", logprobs: true, options: { temperature: 0, num_predict: 3 } }).then((r) => r.logprobs.map((l) => l.token)),
  vector: call("embed", { model: "embeddinggemma", input: ["title: Lost deliveries | text: " + page("lost-deliveries").split("\n").slice(1).join("\n").trim().replace(/^## /gm, "")] }).then((r) => ({ size: r.embeddings[0].length, first: r.embeddings[0].slice(0, 12).map((x) => +x.toFixed(3)) })),
};
const out = { model: MODEL, runs: RUNS, question: q, rule: rule.trim() };
const texts = {};
await Promise.all(Object.entries(jobs).map(async ([k, job]) => {
  const r = await job;
  if (r.texts) texts[k] = r.texts;
  out[k] = r.counts ?? r;
}));
// One real answer of each sort, so a picture can quote it.
const first = (job, ok) => texts[job].find(ok);
out.samples = { none: first("none", (t) => days(t) === "30 days"), page: first("page", (t) => days(t) === "14 days"), still: first("page", (t) => days(t) === "30 days"), wrong: first("wrong", (t) => days(t) === "14 days") };
const ordered = Object.fromEntries(["model", "runs", "question", "rule", "samples", ...Object.keys(jobs)].map((k) => [k, out[k]]));
fs.writeFileSync(path.join(root, "src/data/model.json"), JSON.stringify(ordered, null, 1) + "\n");
// All texts, to read them and check the counting by hand.
if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify(texts, null, 1));
