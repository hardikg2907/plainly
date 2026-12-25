export interface Entry {
  id: string;
  group: string;
  title: string;
  /** Shown under the title. */
  detail: string;
  to: string;
  /** An action in place of an address. Then `to` is empty. */
  act?: string;
  /** The lesson of a follow-up round. */
  round?: { id: string; question: string };
  /** Other names that count as much as the title. */
  also?: string;
  /** Text that can match, but is not shown. */
  more?: string;
}
export interface Doc<T extends Entry = Entry> { entry: T; title: string[]; body: string[]; whole: string }

const STOP = new Set("a an and are at be can do does for from how i in is it my of on or that the this to vs was what when where which why will with you your".split(" "));
const split = (s: string) => s.toLowerCase().replaceAll(/['’]/g, "").match(/[\p{L}\p{N}]+/gu) ?? [];

/** Small words say nothing about the subject, so they count only when there is nothing else. */
export function queryWords(q: string) {
  const all = [...new Set(split(q))];
  const strong = all.filter((w) => !STOP.has(w));
  return strong.length ? strong : all;
}

/** True when one letter was added, left out or changed, or when two neighbours changed places. */
export function oneMistake(a: string, b: string) {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const restA = a.slice(i), restB = b.slice(i);
  return restA.slice(1) === restB.slice(1) || restA.slice(1) === restB || restA === restB.slice(1)
    || (restA[0] === restB[1] && restA[1] === restB[0] && restA.slice(2) === restB.slice(2));
}

/** The reader may still be typing the word, so its beginning is compared too. */
const almost = (typed: string, word: string) =>
  typed.length >= 4 && (oneMistake(typed, word) || (word.length > typed.length && [-1, 0, 1].some((d) => oneMistake(typed, word.slice(0, typed.length + d)))));

function quality(typed: string, words: string[], forgive: boolean) {
  let best = 0;
  for (const w of words) {
    if (w === typed) return 4;
    if (w.startsWith(typed)) best = Math.max(best, 3);
    else if (typed.length >= 4 && w.includes(typed)) best = Math.max(best, 2);
    else if (forgive && almost(typed, w)) best = Math.max(best, 1);
  }
  return best;
}

export const toDocs = <T extends Entry>(entries: T[]): Doc<T>[] => entries.map((entry) => ({
  entry,
  title: split(`${entry.title} ${entry.also ?? ""}`),
  body: split(`${entry.detail} ${entry.more ?? ""}`),
  whole: split(entry.title).join(" "),
}));

function run<T extends Entry>(docs: Doc<T>[], words: string[], forgive: (w: string) => boolean) {
  const out: { entry: T; score: number }[] = [];
  for (const d of docs) {
    let score = 0;
    let inTitle = 0;
    let missing = false;
    for (const w of words) {
      const title = quality(w, d.title, forgive(w));
      const body = title ? 0 : quality(w, d.body, forgive(w));
      if (!title && !body) { missing = true; break; }
      if (title) inTitle++;
      score += title * 10 + body;
    }
    if (missing) continue;
    // A title that holds every word always comes before one that holds only some of them.
    if (inTitle === words.length) score += 1000;
    if (d.whole === words.join(" ")) score += 1000;
    out.push({ entry: d.entry, score });
  }
  return out.sort((a, b) => b.score - a.score);
}

/** Every word must match, in any order. Best result first. */
export function find<T extends Entry>(docs: Doc<T>[], q: string) {
  const words = queryWords(q);
  if (!words.length) return [];
  // A word that exists somewhere is not a typing mistake. This stops "test" from finding "text".
  const known = new Set(words.filter((w) => docs.some((d) => quality(w, d.title, false) || quality(w, d.body, false))));
  const strict = run(docs, words, (w) => !known.has(w));
  return strict.length ? strict : run(docs, words, () => true);
}

export function grouped<T extends Entry>(results: { entry: T; score: number }[], max = 5, whole?: string) {
  const groups = new Map<string, T[]>();
  for (const { entry } of results) {
    const list = groups.get(entry.group) ?? [];
    if (list.length < max || entry.group === whole) list.push(entry);
    groups.set(entry.group, list);
  }
  return [...groups].map(([name, entries]) => ({ name, entries }));
}
