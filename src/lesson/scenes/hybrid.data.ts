import { change, coins, reranker } from "@/lib/measured";
import { data, keywords, type Method, placeOf, rank, recall } from "@/lib/search";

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

export const KEYWORDS = {
  size: kw.size,
  code: kw.piecesWith("E-781"),
  words: ["E-781", "order"].map((w) => { const n = kw.piecesWith(w); return { w, n, p: Math.log(1 + (kw.size - n + 0.5) / (n + 0.5)) }; }),
  lit: data.sets.section.chunks.map((c) => c.text.includes("E-781")),
};

const asked = data.questions[PARTS]!;
export const PARTS_ASKED = {
  question: asked.question,
  right: asked.page,
  lists: (["meaning", "keyword", "position"] as Method[]).map((method) => ({ method, pages: rank(method, PARTS).slice(0, 3).map((h) => h.page), place: placeOf(method, PARTS) })),
};

const kinds = <T>(of: (kind: "plain" | "code") => T) => ({ plain: of("plain"), code: of("code") });
export const CHANGE = { joined: kinds((k) => change("meaning", "position", k)), minilm: kinds((k) => change("position", "minilm", k)), mxbai: kinds((k) => change("position", "mxbai", k)) };
export const RECALL = kinds((k) => recall("position", k));
export const RERANK_MS = { minilm: reranker("minilm").ms, mxbai: reranker("mxbai").ms };
export const LOST = CHANGE.joined.plain.worse, WON = CHANGE.joined.code.better;
export const ODDS = { lost: coins(LOST), won: coins(WON) };
export const QUESTION_COUNT = data.questions.length;
