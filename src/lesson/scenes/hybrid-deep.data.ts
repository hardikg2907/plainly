import typedFile from "../../data/hybrid-typed.json";
import { data, keywords, rank, recall, titleOf, tokens } from "@/lib/search";

// Only plain values: the build keeps them and leaves the large files that they come from.
const inTop = (place: number) => place > 0 && place <= 3;

const words = keywords("section");
/** The points of a word, from the number of pieces that have it. The same form as in search.ts. */
const pointsFor = (n: number) => Math.log(1 + (words.size - n + 0.5) / (n + 0.5));
const word = (text: string) => ({ text, pieces: words.piecesWith(text), points: pointsFor(words.piecesWith(text)) });
export const PIECES = words.size;
export const CODE = word("E-781");
export const ORDER = word("order");
export const ERROR = word("error");

/** How much `copies` of a word count. `long` is 1 for a piece of average length. */
const factor = (copies: number, long = 1) => (copies * 2.2) / (copies + 1.2 * long);
export const COPIES = [1, 2, 3, 10].map((n) => ({ n, factor: factor(n) }));
const longOf = (times: number) => 0.25 + 0.75 * times;
export const LENGTHS = [0.5, 1, 2].map((times) => ({ times, long: longOf(times), factor: factor(1, longOf(times)) }));
/** E-781 once and “error” twice, in a piece of average length. */
export const HAND = CODE.points * factor(1) + ERROR.points * factor(2);

const lengths = data.sets.section.chunks.map((c) => tokens(`${titleOf[c.page]} ${c.head ?? ""} ${c.text}`).length);
const length = lengths[data.sets.section.chunks.findIndex((c) => c.text.includes("E-781"))]!;
const average = lengths.reduce((a, b) => a + b, 0) / lengths.length;
/** E-781 in its own list: the length that keyword search counts, and the score that comes out. */
export const LIST = { length, average, part: longOf(length / average), score: CODE.points * factor(1, longOf(length / average)) };

export const COUNTED = { hits: typedFile.counted.filter(inTop).length, n: typedFile.counted.length };
export const BM25 = recall("keyword");

const rrfPoints = (...places: number[]) => places.reduce((sum, p) => sum + 1 / (60 + p), 0);
/** First in one list, second in both, third in both. */
export const RRF = { first: rrfPoints(1), second: rrfPoints(2, 2), third: rrfPoints(3, 3) };
const joinedWith = (k: number, kind?: "plain", weight = 1) => {
  const hits = data.questions.filter((q, i) => {
    if (kind && q.kind !== kind) return false;
    const points = new Map<string, number>();
    for (const [list, w] of [[rank("meaning", i), 1], [rank("keyword", i), weight]] as const) list.forEach((h, place) => points.set(h.page, (points.get(h.page) ?? 0) + w / (k + 1 + place)));
    return inTop([...points].sort((a, b) => b[1] - a[1]).map(([page]) => page).indexOf(q.page) + 1);
  });
  return hits.length;
};
export const CONSTANT = { zero: joinedWith(0), sixty: joinedWith(60), n: data.questions.length, plain: { zero: joinedWith(0, "plain"), sixty: joinedWith(60, "plain") } };

/** The plain questions, with less trust in the keyword list. */
export const WEIGHTED = { n: recall("meaning", "plain").n, vector: recall("meaning", "plain").hits, same: joinedWith(60, "plain"), half: joinedWith(60, "plain", 0.5) };

type Way = "written" | "joined" | "spaced" | "word" | "small";
const way = (name: Way) => {
  const rows = typedFile.typed.filter((r) => r.way === name);
  const count = (key: "meaning" | "keyword" | "joined" | "splitKeyword" | "splitJoined") => rows.filter((r) => inTop(r[key])).length;
  return { n: rows.length, meaning: count("meaning"), keyword: count("keyword"), joined: count("joined"), splitKeyword: count("splitKeyword"), splitJoined: count("splitJoined") };
};
export const TYPED = { written: way("written"), joined: way("joined"), spaced: way("spaced"), word: way("word"), small: way("small") };
const repaired = Object.values(TYPED);
export const REPAIRED = {
  keyword: Math.min(...repaired.map((w) => w.splitKeyword)),
  least: Math.min(...repaired.map((w) => w.splitJoined)),
  most: Math.max(...repaired.map((w) => w.splitJoined)),
  ways: repaired.length,
};
export const OTHER_WORDS = { n: typedFile.other.length, meaning: typedFile.other.filter((r) => inTop(r.meaning)).length, joined: typedFile.other.filter((r) => inTop(r.joined)).length };
/** A few code questions, as typed on the page. */
export const ASKED_CODES = typedFile.typed.filter((r) => r.way === "written").slice(0, 3).map((r) => r.question.match(/E-\d+/)![0]);
