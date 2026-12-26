import { change, reranker } from "@/lib/measured";
import { data, keywords, type Method, placeOf, qIndex, rank, recall, titleOf, tokens } from "@/lib/search";

const CODE = 37; // E-781
const PARTS = 3; // How do I pay in parts?
const right = data.questions[CODE]!.page;
const kw = keywords("section");
const short = (h: { page: string; score: number }) => ({ page: h.page, score: h.score });
const vector = rank("meaning", CODE);

export const CODE_ASKED = { question: data.questions[CODE]!.question, right, place: placeOf("meaning", CODE), keywordPlace: placeOf("keyword", CODE) };
export const TOP = { vector: vector.slice(0, 3).map(short), atPlace: short(vector[placeOf("meaning", CODE) - 1]!), keyword: rank("keyword", CODE).slice(0, 1).map(short), keywordAll: rank("keyword", CODE).map((h) => h.page), vectorAll: vector.map((h) => h.page), joined: rank("position", CODE).slice(0, 3).map(short) };

// The lists were written by a script, so some lines pair a problem with an odd fix. The cards show only lines that make sense.
const FITS = [/bank did not|service is busy|page timed out.*(five minutes|support)/, /card has expired.*(another card|support)/, /field is empty.*(empty field|support)/, /address is not complete.*(empty field|support)/, /too large.*(smaller file|support)/, /session ended.*(Sign in|support)/, /in the past.*(date\.|support)/, /used before.*support/];
const lines = (id: string, code?: string) => {
  const all = data.pages.find((p) => p.id === id)!.body.split("\n").map((l) => l.replace(/^- /, ""));
  const good = all.filter((l) => FITS.some((f) => f.test(l)) && !/(bank|busy).*(field|card|date|file|Sign in)/.test(l));
  const own = all.filter((l) => code && l.startsWith(code));
  return { shown: [...new Set([...own, ...good])].slice(0, 3), left: all.length - Math.min(3, new Set([...own, ...good]).size) };
};
/** The other list with the most lines that make sense. */
const other = data.pages.filter((p) => p.id.startsWith("errors-") && p.id !== right).map((p) => ({ id: p.id, left: lines(p.id).left })).sort((a, b) => a.left - b.left)[0]!.id;
export const CARDS = { right: { id: right, ...lines(right, "E-781") }, other: { id: other, ...lines(other) } };

/** The best score of each page for the code question. */
export const SCORES = [...data.sets.section.chunks.reduce((best, c, i) => best.set(c.page, Math.max(best.get(c.page) ?? 0, data.sets.section.sims[CODE]![i]!)), new Map<string, number>())];

const skuAsked = qIndex("Is SKU-4471 in stock?");
const hasWord = (page: string, word: string) => data.sets.section.chunks.some((c) => c.page === page && tokens(`${titleOf[page]} ${c.head ?? ""} ${c.text}`).includes(word));
/** The three lamp pages, in the order of their codes. */
export const LOOKALIKE = {
  question: data.questions[skuAsked]!.question,
  right: data.questions[skuAsked]!.page,
  pages: rank("meaning", skuAsked).slice(0, 3).map((h) => ({ page: h.page, title: titleOf[h.page]!, score: h.score.toFixed(2), has: hasWord(h.page, "sku-4471") })).sort((a, b) => a.page.localeCompare(b.page)),
};

export const RERANK_MS = [reranker("minilm").ms, reranker("mxbai").ms];
const chunkWords = data.sets.section.chunks.map((c) => tokens(`${titleOf[c.page]} ${c.head ?? ""} ${c.text}`));
/** A few lines of the inverted index: a word, and the numbers of the chunks that have it. */
export const INDEX = ["E-781", "order", "error"].map((w) => ({ w: tokens(w)[0]!, chunks: chunkWords.flatMap((words, i) => (words.includes(tokens(w)[0]!) ? [i + 1] : [])) }));
export const TOTALS = { vector: recall("meaning"), hybrid: recall("position"), reranked: change("position", "mxbai").after };
export const KEYWORDS = {
  size: kw.size,
  code: kw.piecesWith("E-781"),
  words: ["E-781", "order"].map((w) => { const n = kw.piecesWith(w); return { w, n, p: Math.log(1 + (kw.size - n + 0.5) / (n + 0.5)) }; }),
  lit: data.sets.section.chunks.map((c) => c.text.includes("E-781")),
  order: data.sets.section.chunks.map((c) => tokens(`${data.pages.find((p) => p.id === c.page)!.title} ${c.head ?? ""} ${c.text}`).includes(tokens("order")[0]!)),
};

const asked = data.questions[PARTS]!;
const lists = (["meaning", "keyword"] as Method[]).map((method) => rank(method, PARTS).map((h) => h.page));
/** The fused list down to the right page, with the score that each list gave. */
export const FUSED = rank("position", PARTS).slice(0, placeOf("position", PARTS)).map((h) => ({ page: h.page, scores: lists.flatMap((l) => (l.includes(h.page) ? [(1 / (61 + l.indexOf(h.page))).toFixed(4)] : [])) }));
export const PARTS_ASKED = {
  question: asked.question,
  right: asked.page,
  lists: (["meaning", "keyword", "position"] as Method[]).map((method) => ({ method, pages: rank(method, PARTS).slice(0, 3).map((h) => h.page), place: placeOf(method, PARTS) })),
};

const kinds = <T>(of: (kind: "plain" | "code") => T) => ({ plain: of("plain"), code: of("code") });
export const CHANGE = kinds((k) => change("meaning", "position", k));
/** The three questions of a kind that a reranker moved most, with the old and the new place of the right page. */
const moved = (kind: "plain" | "code", first: number, up = kind === "plain") => data.questions
  .map((q, i) => ({ i, kind: q.kind, question: q.question, from: placeOf("position", i), to: reranker("mxbai").places[i]! }))
  .filter((m) => m.kind === kind && (up ? m.from > 3 && m.to <= 3 : m.from <= 3 && m.to > 3))
  .sort((a, b) => Number(b.i === first) - Number(a.i === first) || Math.abs(b.to - b.from) - Math.abs(a.to - a.from))
  .slice(0, 3).map(({ question, from, to }) => ({ question, from, to }));
export const MOVED = { plain: [...moved("plain", PARTS), ...moved("plain", -1, false).slice(0, 1)], code: moved("code", -1) };
const parcel = data.questions.findIndex((q) => q.question === "My parcel never showed up");
export const BOTH = [parcel, CODE].map((i) => ({ question: data.questions[i]!.question, meaning: placeOf("meaning", i), keyword: placeOf("keyword", i) }));
