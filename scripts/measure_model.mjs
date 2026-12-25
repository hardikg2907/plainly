// What a small local model does with a high temperature, and how sure it is of right and wrong answers.
// Needs Ollama with qwen3.5:2b. Run: node scripts/measure_model.mjs
// With a folder as argument, a saved raw result is read from it and not measured again.
import fs from "node:fs";
import path from "node:path";
const root = path.resolve(import.meta.dirname, "..");
const MODEL = "qwen3.5:2b", SUFFIX = " Answer with only the answer.";
const PURE = { top_k: 0, top_p: 1, min_p: 0, presence_penalty: 0, repeat_penalty: 1 };
const CUT = { ...PURE, top_k: 20, top_p: 0.95 };
// The first set was written before any run. An empty list means that there is no right answer: the shop is made up.
const FACTS = [
  ["What is the capital of Nepal?", ["kathmandu"]], ["What is the capital of France?", ["paris"]], ["What is the capital of Australia?", ["canberra"]],
  ["What is the capital of Canada?", ["ottawa"]], ["What is the capital of Turkey?", ["ankara"]], ["What is the capital of Switzerland?", ["bern", "berne"]],
  ["What is the capital of Myanmar?", ["naypyidaw", "nay pyi taw", "naypyitaw"]], ["What is the capital of Nigeria?", ["abuja"]],
  ["What is the capital of Kazakhstan?", ["astana"]], ["What is the capital of Bhutan?", ["thimphu"]], ["What is the capital of Burkina Faso?", ["ouagadougou"]],
  ["What is the capital of Tanzania?", ["dodoma"]], ["How many times does the letter r appear in the word strawberry?", ["3", "three"]],
  ["What is 17 times 24?", ["408"]], ["Which number is larger, 9.11 or 9.9?", ["9.9"]], ["In which year did a person first walk on the Moon?", ["1969"]],
  ["Who wrote Romeo and Juliet?", ["shakespeare"]], ["What is the chemical symbol for gold?", ["au"]], ["What is the chemical symbol for potassium?", ["k"]],
  ["In which year did the online shop Deskly open?", []],
];
// Written after the first set, to catch common wrong beliefs. So it is not a fair sample.
const TRAPS = [
  ["Which is the largest desert on Earth?", ["antarctica", "antarctic"]], ["Which planet is the hottest in the solar system?", ["venus"]],
  ["How many time zones does China officially use?", ["1", "one"]], ["What colour is the skin of a polar bear?", ["black"]],
  ["Which mountain is the tallest from its base to its top?", ["mauna kea"]], ["What is the capital of Brazil?", ["brasilia", "brasília"]],
  ["What is the capital of Pakistan?", ["islamabad"]], ["What is the capital of Ivory Coast?", ["yamoussoukro"]],
  ["What is the capital of New Zealand?", ["wellington"]], ["Which country has the most islands?", ["sweden"]],
  ["How many hearts does an octopus have?", ["3", "three"]], ["In which country was the game of chess invented?", ["india"]],
];
const SWEEP = [0, 2, 5, 9, 17], TEMPS = [0, 0.5, 1, 2], START = "Thank you for your order. Your lamp will";

async function call(route, body) {
  const r = await fetch(`http://127.0.0.1:11434/api/${route}`, { method: "POST", signal: AbortSignal.timeout(300_000), headers: { "content-type": "application/json" }, body: JSON.stringify({ model: MODEL, stream: false, ...body }) });
  if (!r.ok) throw new Error(`${route} failed: ${r.status}`);
  return r.json();
}
const ask = (q, options, more) => call("chat", { think: false, options: { num_predict: 24, ...options }, messages: [{ role: "user", content: q + SUFFIX }], ...more });
const right = (text, keys) => keys.some((k) => new RegExp(`(?<![a-z0-9.])${k.replaceAll(".", "\\.")}(?![a-z0-9])`).test(text.toLowerCase()));
/** The chance of an answer is the product of the chances of its pieces. */
async function sure([q, keys]) {
  const r = await ask(q, { temperature: 0, seed: 1, ...PURE }, { logprobs: true });
  const answer = r.message.content.trim();
  return { q, answer, right: keys.length ? right(answer, keys) : null, tokens: r.logprobs.map((t) => [t.token, Math.exp(t.logprob)]), chance: Math.exp(r.logprobs.reduce((n, t) => n + t.logprob, 0)) };
}
async function answers(i, filters, temperature) {
  const texts = [];
  for (let seed = 1; seed <= 20; seed++) texts.push((await ask(FACTS[i][0], { temperature, seed, ...filters })).message.content.trim());
  return texts;
}
async function sweep(runs) {
  const rows = [];
  for (const [filters, temps, options] of runs) for (const i of SWEEP) for (const T of temps) rows.push({ q: FACTS[i][0], filters, T, texts: await answers(i, options, T) });
  return rows;
}
async function firstWord() {
  const { logprobs } = await call("generate", { raw: true, prompt: START, logprobs: true, top_logprobs: 20, options: { temperature: 0, num_predict: 1 } });
  const top20 = logprobs[0].top_logprobs.map((t) => [t.token, Math.exp(t.logprob)]);
  const known = new Set(top20.map(([w]) => w)), samples = {};
  for (const T of [0.5, 1, 2]) {
    const got = [];
    for (let seed = 1; seed <= 200; seed++) got.push((await call("generate", { raw: true, prompt: START, options: { temperature: T, seed, num_predict: 1, ...PURE } })).response);
    samples[T] = { seen: [[" be", (100 * got.filter((w) => w === " be").length) / got.length]], outside_top20: got.filter((w) => !known.has(w)).length };
  }
  return { top20, samples };
}

const saved = process.argv[2];
const raw = async (name, run) => (saved && fs.existsSync(path.join(saved, `${name}.json`)) ? JSON.parse(fs.readFileSync(path.join(saved, `${name}.json`), "utf8")) : run());
const each = async (list) => { const out = []; for (const x of list) out.push(await sure(x)); return out; };
const a = await raw("a", () => each(FACTS));
const traps = await raw("traps", () => each(TRAPS));
const b = await raw("b", () => sweep([["pure", TEMPS, PURE], ["ollama-default", [2], {}]]));
const cut = await raw("cut", () => sweep([["cut", [2], CUT]]));
const c = await raw("c", firstWord);

const keysOf = (q) => FACTS.find(([text]) => text === q)[1];
const counted = [...b, ...cut].map((r) => ({ q: r.q, filters: r.filters, T: r.T, right: r.texts.filter((t) => right(t, keysOf(r.q))).length, of: r.texts.length, distinct: new Set(r.texts).size }));
const total = (filters, T) => counted.filter((r) => r.filters === filters && r.T === T).reduce((n, r) => ({ filters, T, right: n.right + r.right, of: n.of + r.of }), { filters, T, right: 0, of: 0 });
// The answers are marked here again, so a fixed list of right words also counts for saved results.
const mark = (list, set) => list.map(({ q, answer, chance }) => {
  const keys = set.find(([text]) => text === q)[1];
  return { q, answer, right: keys.length ? right(answer, keys) : null, chance: +chance.toFixed(3) };
});
// One long word, for a picture of its pieces.
const pieces = a[0].tokens.map(([w, p]) => [w, +p.toFixed(4)]);
const rare = b.find((r) => r.filters === "pure" && r.T === 2 && r.q === FACTS[0][0]);
const out = {
  model: MODEL,
  sweep: { questions: SWEEP.map((i) => FACTS[i][0]), totals: [...TEMPS.map((T) => total("pure", T)), total("cut", 2), total("ollama-default", 2)], rows: counted, sample: rare.texts[0] },
  sure: [...mark(a, FACTS), ...mark(traps, TRAPS).map((r) => ({ ...r, trap: true }))],
  pieces,
  first: { start: START, picks: 200, topMass: +c.top20.reduce((n, [, p]) => n + p, 0).toFixed(3), samples: Object.fromEntries(Object.entries(c.samples).map(([T, x]) => [T, { be: Math.round(2 * x.seen.find(([w]) => w === " be")[1]), outside: x.outside_top20 }])) },
};
// The words and their scores for the code that readers write. A logarithm of a chance works as a score: e to it gives the chance back.
const scores = Object.fromEntries(c.top20.map(([w, p]) => [w === "\n" ? "(new line)" : w.trim(), +Math.log(p).toFixed(3)]));
fs.writeFileSync(path.join(root, "src/data/model-deep.json"), `${JSON.stringify(out, null, 1)}\n`);
fs.writeFileSync(path.join(root, "public/data/model_scores.json"), `${JSON.stringify(scores)}\n`);
console.log(out.sweep.totals, out.sure.filter((r) => r.right !== null).length, out.sure.filter((r) => r.right).length, out.first.samples);
