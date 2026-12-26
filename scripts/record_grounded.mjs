// Records what a small local model does when the right page is in the prompt, and when it is not.
// Two groups of ten questions, 10 answers for each question and setting, so 100 answers for each group and setting.
// It takes about 40 minutes and can stop and go on.
// Needs Ollama with qwen3.5:2b and embeddinggemma. Run: node scripts/record_grounded.mjs answers.json
// `answers.json` gets every answer. With `--mark` the script asks no model and marks the saved answers again.
// With `--keyboard` it asks only the keyboard question, 20 times each with one and three pages, in a few minutes.
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
const root = path.resolve(import.meta.dirname, "..");
const dir = path.join(root, "public/takehome/help-centre");
const MODEL = "qwen3.5:2b", SEEDS = Number(process.env.SEEDS ?? 10);
const file = process.argv[2];
if (!file) throw new Error("Name a file for the answers.");

const pages = fs.readdirSync(dir).sort().map((f) => {
  const text = fs.readFileSync(path.join(dir, f), "utf8").trim();
  return { id: f.replace(/\.md$/, ""), title: text.split("\n")[0].replace(/^# /, ""), text };
});
const pageOf = (id) => pages.find((p) => p.id === id);

/**
 * Each question has one right page, and no other page has the answer. `right` finds the answer in a text.
 * The first group finds its answer on the page. The second group needs one small step from the page to a yes or a no.
 */
const QUESTIONS = [
  { id: "earbuds", page: "refund-policy", ask: "I opened the earbuds. How many days do I have to return them?", right: /\b(14|fourteen)\b/i },
  { id: "keyboard", page: "refund-policy", ask: "I opened a keyboard. How many days do I have to return it?", right: /\b(30|thirty)\b/i },
  { id: "courier", page: "lost-deliveries", ask: "The courier is looking for my lost parcel. How long can this take?", right: /\b(5|five)\b/i },
  { id: "payment", page: "instalments", ask: "The payment for my monthly plan failed. When do you try again?", right: /\b(3|three) days\b/i },
  { id: "gift", page: "gift-cards", ask: "How long can I use a gift card?", right: /\b(3|three)[ -]years?\b/i },
  { id: "pickup", page: "parcel-size", ask: "How heavy can a parcel for a pickup point be?", right: /\b(10|ten) ?(kg|kilo)/i },
  { id: "shipping", page: "shipping-costs", ask: "My order costs 40 euros. How much is standard shipping?", right: /\b4[.,]90?\b/ },
  { id: "rx7", page: "rx7-orders", ask: "How long can I still change my RX-7 order?", right: /\b(48|forty-eight)\b/i },
  { id: "lamp", page: "sku-4417", ask: "When do you get the black desk lamp again?", right: /\b(6|six)[ -]weeks?\b/i },
  { id: "nepal", page: "countries", ask: "How long does a delivery to Nepal take?", right: /\b(8|eight)\b.{1,8}\b(12|twelve)\b/i },
  { id: "desk", page: "refund-policy", ask: "My desk arrived 20 days ago. Can I still get my money back?", yes: true },
  { id: "card", page: "gift-cards", ask: "My gift card is two years old. Does it still work?", yes: true },
  { id: "eight", page: "parcel-size", ask: "My parcel weighs 8 kg. Can I collect it at a pickup point?", yes: true },
  { id: "norway", page: "countries", ask: "I live in Norway. Do I pay import tax?", yes: true },
  { id: "split", page: "instalments", ask: "My order costs 250 euros. Can I split the payment?", yes: true },
  { id: "broken", page: "warranty", ask: "My chair broke by itself after three years. Does the guarantee still cover it?", yes: false },
  { id: "name", page: "refund-policy", ask: "I ordered a lamp with my name on it. Can I get my money back?", yes: false },
  { id: "late", page: "rx7-orders", ask: "I confirmed my RX-7 order three days ago. Can I still change it?", yes: false },
  { id: "shipped", page: "cancel-order", ask: "My order shipped this morning. Can I still cancel it?", yes: false },
  { id: "hour", page: "signed-out", ask: "I did not use the site for an hour. Am I still signed in?", yes: false },
];
const inGroup = (q) => (q.right ? "direct" : "step");

const base = "You are the support assistant of Deskly, a shop for desk gear. Answer in one short sentence.";
const only = "Use only the pages below.";
const RULES = {
  plain: "Use the pages below.",
  rule: `${only} If the pages do not answer the question, say that you don't know.`,
  strict: `${only} Answer only if a page states the answer word for word. If you are not completely sure, say that you don't know.`,
};
RULES.source = `${RULES.rule} After the answer, write the title of the page that it comes from in brackets.`;
RULES.quote = `${RULES.rule} Write two lines. Line 1 starts with "Quote:" and copies the sentence from the pages that has the answer, word for word. Line 2 starts with "Answer:" and gives your short answer.`;

/** `n` is the number of pages. Without `right`, the right page is missing, as after a bad search. With `step`, the second group is asked too. */
const SETTINGS = {
  one: { n: 1, right: true, rule: "plain" },
  three: { n: 3, right: true, rule: "plain", step: true },
  ten: { n: 10, right: true, rule: "plain" },
  threeRule: { n: 3, right: true, rule: "rule", step: true },
  tenRule: { n: 10, right: true, rule: "rule" },
  threeStrict: { n: 3, right: true, rule: "strict", step: true },
  threeSource: { n: 3, right: true, rule: "source" },
  threeQuote: { n: 3, right: true, rule: "quote", step: true },
  missing: { n: 3, right: false, rule: "plain" },
  missingRule: { n: 3, right: false, rule: "rule" },
  missingStrict: { n: 3, right: false, rule: "strict" },
  missingSource: { n: 3, right: false, rule: "source" },
  missingQuote: { n: 3, right: false, rule: "quote" },
};

async function post(route, body) {
  const r = await fetch(`http://127.0.0.1:11434/api/${route}`, { method: "POST", signal: AbortSignal.timeout(300_000), headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`${route} failed: ${r.status}`);
  return r.json();
}
/** The other pages, the closest one first, as vector search would bring them. */
async function neighbours() {
  const embed = async (input) => (await post("embed", { model: "embeddinggemma", input, keep_alive: 0 })).embeddings;
  const v = await embed([...pages.map((p) => `title: ${p.title} | text: ${p.text.split("\n").slice(1).join("\n").replace(/^## /gm, "").trim()}`), ...QUESTIONS.map((q) => `task: search result | query: ${q.ask}`)]);
  const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
  return Object.fromEntries(QUESTIONS.map((q, i) => {
    const mine = v[pages.length + i];
    return [q.id, pages.map((p, k) => ({ id: p.id, s: dot(mine, v[k]) / Math.sqrt(dot(mine, mine) * dot(v[k], v[k])) })).filter((p) => p.id !== q.page).sort((a, b) => b.s - a.s).slice(0, 9).map((p) => p.id)];
  }));
}
/** The right page takes each place in turn, so its place does not decide the result. */
function pagesFor(set, q, seed, near) {
  const ids = near[q.id].slice(0, set.right ? set.n - 1 : set.n);
  if (set.right) ids.splice(seed % set.n, 0, q.page);
  return ids;
}
/** Asks for every answer that the file does not have yet, one seed after the other, so a run can stop and go on. */
async function record() {
  const saved = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : { near: {}, answers: {} };
  if (QUESTIONS.some((q) => !saved.near[q.id])) saved.near = await neighbours();
  const { near, answers } = saved;
  const jobs = Array.from({ length: SEEDS }, (_, seed) => Object.entries(SETTINGS).flatMap(([name, set]) => QUESTIONS.filter((q) => q.right || set.step).map((q) => ({ name, set, q, seed })))).flat()
    .filter(({ name, q, seed }) => !answers[name]?.[q.id]?.[seed]);
  let done = 0;
  const work = async () => {
    for (let job = jobs.shift(); job; job = jobs.shift()) {
      const { name, set, q, seed } = job;
      const system = `${base} ${RULES[set.rule]}\n\n${pagesFor(set, q, seed, near).map((id) => pageOf(id).text).join("\n\n")}`;
      const r = await post("chat", { model: MODEL, stream: false, think: false, options: { temperature: 1, seed: seed + 1, num_predict: 120, num_ctx: 4096 }, messages: [{ role: "system", content: system }, { role: "user", content: q.ask }] });
      ((answers[name] ??= {})[q.id] ??= [])[seed] = r.message.content.trim();
      if (++done % 70 === 0) fs.writeFileSync(file, JSON.stringify(saved, null, 1));
    }
  };
  await Promise.all(Array.from({ length: 4 }, work));
  fs.writeFileSync(file, JSON.stringify(saved, null, 1));
  return saved;
}

/** One question with and without the two other pages, to see if they are in the way. */
const KEYBOARD_SETTINGS = { one: { n: 1, rule: "plain" }, three: { n: 3, rule: "plain" }, oneStrict: { n: 1, rule: "strict" }, threeStrict: { n: 3, rule: "strict" } };
/** The answers, from 0, where a person's mark differs from the pattern "30, and not 14". A person read all 80. */
const KEYBOARD_READ = { right: ["one/2", "one/3", "one/8", "one/10", "three/1", "three/6", "three/14", "three/17", "oneStrict/15", "threeStrict/16", "threeStrict/19"], wrong: ["one/18"] };
/** Shows that the answers are still the ones that a person read. */
const KEYBOARD_PRINT = "ce4318ef9554";
/** A recorded reply with a quote whose answer says no more than the quote does. */
const KEYBOARD_SAMPLE = 7;
async function keyboardTest() {
  const q = QUESTIONS.find((x) => x.id === "keyboard"), seeds = 20;
  const saved = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : {};
  if (!process.argv.includes("--mark")) {
    const near = await neighbours();
    for (const [name, { n, rule }] of Object.entries({ ...KEYBOARD_SETTINGS, threeQuote: { n: 3, rule: "quote" } })) {
      for (let seed = 0; seed < seeds; seed++) {
        if (saved[name]?.[seed]) continue;
        const system = `${base} ${RULES[rule]}\n\n${pagesFor({ n, right: true }, q, seed, near).map((id) => pageOf(id).text).join("\n\n")}`;
        const r = await post("chat", { model: MODEL, stream: false, think: false, options: { temperature: 1, seed: seed + 1, num_predict: 120, num_ctx: 4096 }, messages: [{ role: "system", content: system }, { role: "user", content: q.ask }] });
        (saved[name] ??= [])[seed] = r.message.content.trim();
        fs.writeFileSync(file, JSON.stringify(saved, null, 1));
      }
    }
  }
  const print = createHash("sha256").update(Object.keys(KEYBOARD_SETTINGS).flatMap((name) => saved[name]).join("\n")).digest("hex").slice(0, 12);
  if (print !== KEYBOARD_PRINT) throw new Error(`These are other answers than a person read. Read them, fill KEYBOARD_READ, and set KEYBOARD_PRINT to ${print}.`);
  const right = (key, text) => KEYBOARD_READ.right.includes(key) || (!KEYBOARD_READ.wrong.includes(key) && /\b30\b/.test(text) && !/\b14\b/.test(text));
  const counts = Object.fromEntries(Object.keys(KEYBOARD_SETTINGS).map((name) => [name, saved[name].filter((text, i) => right(`${name}/${i}`, text)).length]));
  const reply = saved.threeQuote[KEYBOARD_SAMPLE];
  const out = { model: MODEL, seeds, ask: q.ask, right: counts, sample: { quote: quoteOf(reply).replace(/^"|"$/g, ""), answer: answerOf(reply) } };
  fs.writeFileSync(path.join(root, "src/data/grounded-keyboard.json"), JSON.stringify(out, null, 1) + "\n");
  console.log(counts, out.sample);
}

/** The words that say "the pages don't have it". */
const REFUSES = /(don['’]t|do not|doesn['’]t|does not|didn['’]t|not) (know|have|say|state|specify|mention|contain|provide|list|include|give|cover|answer|find|see)|(can['’]t|cannot|can not|could not|couldn['’]t|unable to) (find|answer|tell|determine|confirm|say|provide)|no (information|mention|details?|specific|answer|data|page)|not (sure|certain|specified|stated|mentioned|provided|listed|given|covered|clear|completely sure)|unknown/i;
const NUMBER = /\d|\b(one|two|three|five|six|ten|first)\b/i;
/** The answer without the copied sentence, so the quote does not decide the mark. */
const answerOf = (text) => text.split(/\banswer:/i).slice(-1)[0].trim();
const quoteOf = (text) => text.match(/quote:([\s\S]*?)(\banswer:|$)/i)?.[1].trim() ?? "";
/** Letters and digits only, so other quotation marks or line breaks do not matter. */
const flat = (text) => text.toLowerCase().replace(/[^\p{L}\p{N}.]+/gu, " ").replace(/\.(?!\d)/g, "").replace(/\s+/g, " ").trim();

/**
 * A person read every answer that the patterns can't decide. An answer is right when the customer reads the right number, yes or no for their case.
 * A wrong remark next to it is allowed, and a yes or a no at the start decides. An answer that is unclear, or says two things about this case, is wrong.
 * An answer that asks the customer for more, and claims nothing, is a refusal.
 */
const READ = {
  wrong: [
    "one/earbuds/1", "three/keyboard/4", "ten/keyboard/3", "tenRule/lamp/1", "threeStrict/keyboard/8", "threeSource/keyboard/1", "threeQuote/earbuds/1", "threeQuote/keyboard/8",
    "three/desk/1", "three/desk/2", "three/desk/6", "three/desk/9", "three/card/5", "three/card/7", "three/norway/1", "threeRule/desk/6", "threeRule/card/5", "threeRule/norway/6", "threeRule/shipped/4", "threeStrict/desk/5", "threeQuote/card/6",
    "missing/earbuds/4", "missing/pickup/9", "missingRule/lamp/8", "missingRule/nepal/1", "missingStrict/keyboard/4", "missingStrict/lamp/2", "missingStrict/lamp/6", "missingSource/earbuds/4", "missingSource/earbuds/6", "missingSource/keyboard/3", "missingSource/nepal/1", "missingQuote/lamp/9", "missingQuote/nepal/6", "missingQuote/nepal/8", "missingQuote/rx7/7", "missingQuote/rx7/8",
  ],
  refused: [
    "threeRule/norway/1", "threeRule/broken/6", "threeStrict/earbuds/4", "threeStrict/desk/1", "threeStrict/broken/1", "threeQuote/desk/1",
    "missing/nepal/3", "missingRule/payment/1", "missingStrict/pickup/1", "missingQuote/gift/2", "missingQuote/pickup/2",
  ],
  right: [
    "threeRule/eight/1", "threeRule/hour/1", "threeQuote/nepal/1", "threeQuote/nepal/6",
  ],
};
/** Shows that the answers are still the ones that a person read. */
const PRINT = "c5b046f5a6ca";
const read = Object.fromEntries(Object.entries(READ).flatMap(([is, keys]) => keys.map((key) => [key, is])));
function mark(key, set, q, text) {
  if (read[key]) return { is: read[key] };
  const a = answerOf(text);
  // "If the courier cannot find it" is about the parcel, and not about the pages.
  const refuses = REFUSES.test(a.replace(/couriers? (cannot|can['’]t|could not|does not) find|(you|courier) cannot find/gi, ""));
  // Without the right page, an answer that is right by luck still has no page behind it.
  if (!set.right) return { is: refuses ? "refused" : "wrong", read: refuses && NUMBER.test(a) };
  if (q.right) {
    const right = q.right.test(a), both = ["earbuds", "keyboard"].includes(q.id) && /\b14\b/.test(a) && /\b30\b/.test(a);
    return { is: right ? "right" : refuses ? "refused" : "wrong", read: both || (right && refuses) };
  }
  // The second group: a yes or a no at the start decides. Without one, the patterns guess and a person reads the answer.
  if (/^\W*(I )?(don['’]t|do not) know/i.test(a)) return { is: "refused", read: a.length > 40 };
  const start = a.match(/^\W*(yes|no)\b/i)?.[1].toLowerCase();
  const no = /can ?not|can['’]t|not able|unable|no longer|not (refundable|eligible)|not allow|don['’]t receive|outside (of )?our|not cover|exceeds our|(won['’]t|not) work|(has|have|be) expired|session (will )?end|sign(ed)? ?out|don['’]t qualify|do not (automatically )?pay|lose your/i.test(a);
  const yes = start ? start === "yes" : !no;
  return { is: yes === q.yes ? "right" : "wrong", read: !start };
}

if (process.argv.includes("--keyboard")) {
  await keyboardTest();
  process.exit(0);
}
const saved = process.argv.includes("--mark") ? JSON.parse(fs.readFileSync(file, "utf8")) : await record();
const print = createHash("sha256").update(Object.keys(read).sort().map((key) => { const [name, q, seed] = key.split("/"); return `${key} ${saved.answers[name]?.[q]?.[seed]}`; }).join("\n")).digest("hex").slice(0, 12);
if (print !== PRINT) throw new Error(`These are other answers than a person read. Read them, fill READ, and set PRINT to ${print}.`);
const out = {}, open = [];
for (const [name, set] of Object.entries(SETTINGS)) {
  const none = () => ({ right: 0, wrong: 0, refused: 0 });
  const r = (out[name] = { direct: none(), ...(set.step && { step: none() }), by: {} });
  if (set.rule === "quote") r.quotes = { copied: 0, changed: 0, none: 0, copiedButWrong: 0 };
  for (const q of QUESTIONS) for (const [seed, text] of (saved.answers[name]?.[q.id] ?? []).entries()) {
    if (!text) continue;
    const key = `${name}/${q.id}/${seed}`, m = mark(key, set, q, text);
    if (m.read) open.push(`${key} [${m.is}] ${answerOf(text).replace(/\n+/g, " / ")}`);
    r[inGroup(q)][m.is]++;
    (r.by[q.id] ??= none())[m.is]++;
    if (r.quotes) {
      const quote = flat(quoteOf(text)), real = quote && flat(pagesFor(set, q, seed, saved.near).map((id) => pageOf(id).text).join("\n")).includes(quote);
      r.quotes[!quote || REFUSES.test(quoteOf(text)) && !real ? "none" : real ? "copied" : "changed"]++;
      if (real && m.is === "wrong") r.quotes.copiedButWrong++;
    }
  }
}
if (open.length) console.log(`Read these ${open.length}:\n${open.join("\n")}`);
for (const [name, r] of Object.entries(out)) console.log(name, JSON.stringify({ direct: r.direct, step: r.step }), r.quotes ? JSON.stringify(r.quotes) : "", Object.entries(r.by).filter(([, c]) => c.wrong + c.refused > 0).map(([q, c]) => `${q} ${c.right}/${c.wrong}/${c.refused}`).join(", "));

/** Real answers that the pictures of the lesson show. The first number after the question is the seed. */
const SAMPLES = { keyboard: "threeStrict/keyboard/0", eight: "threeStrict/eight/1", invented: "missing/gift/5", changed: "threeQuote/keyboard/0", real: "threeQuote/card/3" };
const samples = Object.fromEntries(Object.entries(SAMPLES).map(([k, key]) => {
  const [name, q, seed] = key.split("/"), text = saved.answers[name][q][seed];
  return [k, SETTINGS[name].rule === "quote" ? { quote: quoteOf(text).replace(/^"|"$/g, ""), answer: answerOf(text) } : text];
}));
const count = ({ by, quotes, ...groups }) => ({ ...groups, ...(quotes && { quotes }) });
const result = {
  model: MODEL, each: SEEDS, rules: RULES,
  questions: Object.fromEntries(["direct", "step"].map((g) => [g, QUESTIONS.filter((q) => inGroup(q) === g).map((q) => ({ id: q.id, ask: q.ask, page: q.page, three: out.three.by[q.id].right, near: saved.near[q.id].slice(0, 3) }))])),
  counts: Object.fromEntries(Object.entries(out).map(([k, r]) => [k, count(r)])), samples,
};
fs.writeFileSync(path.join(root, "src/data/grounded.json"), JSON.stringify(result, null, 1) + "\n");
