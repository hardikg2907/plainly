// Records real answers of a small local model for lesson 1. Needs Ollama. Run: node scripts/record_answers.mjs
import fs from "node:fs";
import path from "node:path";
const root = path.resolve(import.meta.dirname, "..");
const page = (id) => fs.readFileSync(path.join(root, "public/takehome/help-centre", `${id}.md`), "utf8");
const q = "I opened the earbuds. How many days do I have to return them?";
const base = "You are the support assistant of Deskly, a shop for desk gear. Answer in one short sentence.";
const MODEL = "qwen3.5:2b";
async function ask(system) {
  const r = await fetch("http://127.0.0.1:11434/api/chat", { method: "POST", signal: AbortSignal.timeout(90_000), headers: { "content-type": "application/json" },
    body: JSON.stringify({ model: MODEL, stream: false, think: false, options: { temperature: 0, seed: 7 }, messages: [{ role: "system", content: system }, { role: "user", content: q }] }) });
  if (!r.ok) throw new Error(`chat failed: ${r.status}`);
  return (await r.json()).message.content.trim();
}
const rule = " Use only the page below. If the page does not answer the question, say that you don't know.";
const out = { model: MODEL, question: q, none: await ask(base), right: await ask(`${base} Use the page below.\n\n${page("refund-policy")}`), wrong: await ask(`${base} Use the page below.\n\n${page("warranty")}`), wrongWithRule: await ask(`${base}${rule}\n\n${page("warranty")}`) };
fs.writeFileSync(path.join(root, "src/data/answers.json"), JSON.stringify(out, null, 2) + "\n");
console.log(out);
