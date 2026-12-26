import raw from "../data/search.json";

export type Cut = "page" | "section" | "tiny";
export type Method = "meaning" | "keyword" | "sum" | "position" | "router";
export type Kind = "plain" | "code";
export interface Piece { page: string; head?: string; text: string }
export interface Hit { page: string; score: number; piece: number }
interface Data {
  model: string;
  pages: { id: string; title: string; body: string }[];
  questions: { id: number; question: string; page: string; kind: Kind; must: string[] }[];
  sets: Record<Cut, { chunks: Piece[]; sims: number[][] }>;
  /** The score of one long text made from all normal pages, for each question. */
  joined: number[];
  map: { pages: Record<string, [number, number]>; questions: Record<string, [number, number]> };
}
export const data = raw as unknown as Data;
export const titleOf = Object.fromEntries(data.pages.map((p) => [p.id, p.title])) as Record<string, string>;

const STOP = new Set("a an and are at be by can do does for from get has have how i in is it its me my not of on or that the to up was what when where which will with you your we our".split(" "));
export const tokens = (s: string) =>
  (s.toLowerCase().match(/[a-z]+-[a-z]?\d+|[a-z]+|\d+/g) ?? []).filter((t) => !STOP.has(t)).map((t) => (t.length > 4 ? t.replace(/(ing|ed|es|s)$/, "") : t));

// BM25 with the usual defaults (k1 = 1.2, b = 0.75).
function keywordIndex(cut: Cut) {
  const docs = data.sets[cut].chunks.map((c) => tokens(`${cut === "tiny" ? "" : `${titleOf[c.page]} ${c.head ?? ""}`} ${c.text}`));
  const avg = docs.reduce((a, d) => a + d.length, 0) / docs.length;
  const seen = new Map<string, number>();
  for (const d of docs) for (const t of new Set(d)) seen.set(t, (seen.get(t) ?? 0) + 1);
  const score = (q: string) => {
    const words = [...new Set(tokens(q))];
    return docs.map((d) =>
      words.reduce((sum, t) => {
        const f = d.filter((x) => x === t).length;
        if (!f) return sum;
        const df = seen.get(t)!;
        return sum + (Math.log(1 + (docs.length - df + 0.5) / (df + 0.5)) * f * 2.2) / (f + 1.2 * (0.25 + (0.75 * d.length) / avg));
      }, 0),
    );
  };
  return { score, piecesWith: (word: string) => seen.get(tokens(word)[0] ?? "") ?? 0, size: docs.length };
}
const indexes: Partial<Record<Cut, ReturnType<typeof keywordIndex>>> = {};
export const keywords = (cut: Cut = "section") => (indexes[cut] ??= keywordIndex(cut));

function bestPages(scores: number[], cut: Cut): Hit[] {
  const out: Hit[] = [];
  const seen = new Set<string>();
  for (const [piece, score] of scores.map((s, i) => [i, s] as const).filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1])) {
    const { page } = data.sets[cut].chunks[piece]!;
    if (seen.has(page)) continue;
    seen.add(page);
    out.push({ page, score, piece });
    if (out.length === 20) break;
  }
  return out;
}

export function rank(method: Method, q: number, cut: Cut = "section"): Hit[] {
  const text = data.questions[q]!.question;
  if (method === "router") return rank(/\b[a-z]{1,4}-?\d{2,}\b/i.test(text) ? "keyword" : "meaning", q, cut);
  const meaning = bestPages(data.sets[cut].sims[q]!, cut);
  if (method === "meaning") return meaning;
  const keyword = bestPages(keywords(cut).score(text), cut);
  if (method === "keyword") return keyword;
  const joined = new Map<string, Hit>();
  for (const list of [meaning, keyword])
    list.forEach((h, i) => {
      const add = method === "sum" ? h.score : 1 / (61 + i);
      const old = joined.get(h.page);
      joined.set(h.page, { page: h.page, piece: old?.piece ?? h.piece, score: (old?.score ?? 0) + add });
    });
  return [...joined.values()].sort((a, b) => b.score - a.score);
}

export const placeOf = (method: Method, q: number, cut: Cut = "section") => rank(method, q, cut).findIndex((h) => h.page === data.questions[q]!.page) + 1;

export function recall(method: Method, kind?: Kind, cut: Cut = "section", k = 3) {
  const rows = data.questions.map((q, i) => ({ q, i })).filter(({ q }) => !kind || q.kind === kind);
  return { hits: rows.filter(({ i }) => { const p = placeOf(method, i, cut); return p > 0 && p <= k; }).length, n: rows.length };
}

export function topPieces(q: number, cut: Cut, k = 3) {
  return data.sets[cut].sims[q]!.map((score, piece) => ({ piece, score })).sort((a, b) => b.score - a.score).slice(0, k).map((x) => ({ ...x, ...data.sets[cut].chunks[x.piece]! }));
}
/** Mean reciprocal rank: 1 point for first place, 1/2 for second, and so on, then the average. */
export const mrr = (method: Method) => data.questions.reduce((sum, _, i) => { const p = placeOf(method, i); return sum + (p ? 1 / p : 0); }, 0) / data.questions.length;
export const hasAnswer = (q: number, cut: Cut, k = 3) => {
  const text = topPieces(q, cut, k).map((p) => p.text).join(" ");
  return data.questions[q]!.must.some((m) => text.includes(m));
};
const plain = data.questions.map((_, i) => i).filter((i) => data.questions[i]!.kind === "plain");
export const answered = (cut: Cut, k = 3) => ({ hits: plain.filter((i) => hasAnswer(i, cut, k)).length, n: plain.length });
/** The average score of the right text for the plain questions, by the size of the piece. A right section is the one that has the answer. */
export const rightScore = (cut: "section" | "page" | "joined") =>
  plain.reduce((sum, i) => {
    if (cut === "joined") return sum + data.joined[i]!;
    const { page, must } = data.questions[i]!;
    const right = data.sets[cut].chunks.findIndex((c) => c.page === page && (cut === "page" || must.some((m) => c.text.includes(m))));
    return sum + data.sets[cut].sims[i]![right]!;
  }, 0) / plain.length;
const countWords = (s: string) => s.split(/\s+/).filter(Boolean).length;
export const wordsSent = (cut: Cut) => Math.round(plain.reduce((a, i) => a + topPieces(i, cut).reduce((s, p) => s + countWords(p.text), 0), 0) / plain.length);
// English text is about 1.35 tokens per word.
export const tokensPerPage = Math.round((data.pages.reduce((a, p) => a + countWords(p.body), 0) / data.pages.length) * 1.35);
export const qIndex = (text: string) => data.questions.findIndex((q) => q.question === text);
