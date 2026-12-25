// The numbers of the lesson `rag`. Needs Ollama with qwen3.5:2b.
// Run: node scripts/measure_rag.mjs count | alone | pages
import fs from "node:fs";
const read = (p) => JSON.parse(fs.readFileSync(new URL(p, import.meta.url), "utf8"));
const write = (p, v) => fs.writeFileSync(new URL(p, import.meta.url), `${JSON.stringify(v, null, 1)}\n`);
const search = read("../src/data/search.json");
const MODEL = "qwen3.5:2b";
const OPTIONS = { temperature: 0, seed: 1, top_k: 0, top_p: 1, presence_penalty: 0 };

async function ask(route, body) {
  const res = await fetch(`http://127.0.0.1:11434/api/${route}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ model: MODEL, stream: false, ...body }), signal: AbortSignal.timeout(600_000) });
  if (!res.ok) throw new Error(`${route} failed: ${res.status}`);
  return res.json();
}

/** What the model counts for the page bodies, without the few tokens around them. */
async function count() {
  const tokens = async (text) => (await ask("generate", { raw: true, prompt: `Pages:\n\n${text}`, options: { temperature: 0, num_predict: 1 } })).prompt_eval_count;
  const frame = await tokens("");
  const of = async (pages) => {
    const bodies = pages.map((p) => p.body);
    const words = bodies.join(" ").split(/\s+/).filter(Boolean).length;
    return { pages: pages.length, words, tokens: (await tokens(bodies.join("\n\n"))) - frame };
  };
  const codes = (p) => p.id.startsWith("errors-");
  write("../src/data/rag-tokens.json", { model: MODEL, all: await of(search.pages), plain: await of(search.pages.filter((p) => !codes(p))), codes: await of(search.pages.filter(codes)) });
}

// Each question without a page, and with the right one.
async function alone() {
  const base = "You are the support assistant of Deskly, a shop for desk gear. Answer in one short sentence.";
  const rows = [];
  for (const { kind, question, page } of search.questions) {
    const right = search.pages.find((p) => p.id === page);
    const answer = async (system) => (await ask("chat", { think: false, options: { ...OPTIONS, num_predict: 90 }, messages: [{ role: "system", content: system }, { role: "user", content: question }] })).message.content.trim();
    rows.push({ kind, question, alone: await answer(base), page: await answer(`${base} Use the page below.\n\n# ${right.title}\n${right.body}`) });
  }
  write("../src/data/rag-alone.json", { model: MODEL, rows });
}

/** The two real pages that the reader's Python gets. */
function pages() {
  const wanted = ["Parcel size limits", "Error codes, address book, list 3"];
  write("../public/data/rag_pages.json", Object.fromEntries(wanted.map((title) => [title, search.pages.find((p) => p.title === title).body])));
}

await { count, alone, pages }[process.argv[2]]();
