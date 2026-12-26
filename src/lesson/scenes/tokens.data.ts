/** What the pictures of the lesson `tokens` show: the measured tokenizers, and the merges of the two examples that the reader runs. */
import data from "@/data/tokens.json";

export interface Token { t: string; id: number }
const tokens = (list: (string | number)[][]): Token[] => list.map(([t, id]) => ({ t: String(t), id: Number(id) }));
const one = (text: keyof typeof data.strings) => tokens(data.strings[text]);
const factor = (a: number, b: number) => Number((a / b).toFixed(1));

export const SHORT = tokens(data.short);
export const MESSAGE = { ...data.message, list: tokens(data.message.tokens) };
export const VOCABULARY = data.vocabulary;
export const ROWS = data.rows.map(([id, t]) => ({ id: Number(id), t: String(t) }));
export const LAMP_TOKENS = one(" lamp");
export const LAMP = one(" lamp")[0]!, BARE = one("lamp")[0]!, CAPITAL = one("Lamp"), BE = one(" be")[0]!;
export const EARBUDZ = one(" earbudz"), LONG = one(" hydrochlorothiazide"), NUMBER = one("10000"), OPENAI_NUMBER = data.openai["10000"];
export const RUNE = { sign: "ᚠ", bytes: [...new TextEncoder().encode("ᚠ")], tokens: one("ᚠ") };
export const BYTES = data.bytes;
export const WORD_BYTES = [...new TextEncoder().encode("lamp")];

export interface Round { words: { parts: string[]; times: number }[]; pairs: { a: string; b: string; n: number }[] }
/** The same steps as the build: count each pair, join the first most frequent one, count again. */
function rounds(words: readonly (readonly [string, number])[], merges: number): Round[] {
  let now = words.map(([w, times]) => ({ parts: [...w], times }));
  return Array.from({ length: merges + 1 }, () => {
    const found = new Map<string, { a: string; b: string; n: number }>();
    for (const { parts, times } of now) for (let i = 0; i + 1 < parts.length; i++) {
      const key = `${parts[i]} ${parts[i + 1]}`, pair = found.get(key) ?? { a: parts[i]!, b: parts[i + 1]!, n: 0 };
      found.set(key, { ...pair, n: pair.n + times });
    }
    const pairs = [...found.values()].sort((x, y) => y.n - x.n);
    const state = { words: now, pairs };
    const best = pairs[0];
    if (best) now = now.map(({ parts, times }) => ({ parts: join(parts, best.a, best.b), times }));
    return state;
  });
}
function join(parts: string[], a: string, b: string) {
  const out: string[] = [];
  for (let i = 0; i < parts.length; i++) {
    if (parts[i] === a && parts[i + 1] === b) { out.push(a + b); i++; } else out.push(parts[i]!);
  }
  return out;
}
export const TOY = rounds([["ship", 3], ["shop", 2], ["chip", 1]], 3);
export const HAND = rounds([["lamp", 5], ["lamps", 2], ["stamp", 2], ["camera", 1]], 3);
/** The word that was not counted, after each saved merge in turn. */
export const CHIPS = TOY.slice(0, 3).reduce((all, r) => [...all, join(all.at(-1)!, r.pairs[0]!.a, r.pairs[0]!.b)], [[..."chips"]]);

export const PAGES = data.pages_start;
export const REFUND = data.refund;
const NAMES = [["cl100k_base", "An older one of OpenAI"], ["o200k_base", "A newer one of OpenAI"], ["qwen", "Our model"]] as const;
export const LANGUAGES = NAMES.map(([key, name]) => ({
  key, name,
  en: data.refund.en.tokens[key], hi: data.refund.hi.tokens[key], times: factor(data.refund.hi.tokens[key], data.refund.en.tokens[key]),
  human: factor(data.udhr.hi.tokens[key], data.udhr.en.tokens[key]), entries: VOCABULARY[key].entries, hindi: VOCABULARY[key].hindi,
}));
export const BYTE_TIMES = factor(data.refund.hi.bytes, data.refund.en.bytes);
export const HINDI_WORD = data.hindi_word;
export const KINDS = { prose: factor(data.kinds.prose.characters, data.kinds.prose.tokens), codes: factor(data.kinds.codes.characters, data.kinds.codes.tokens) };

const chat = data.chat;
export const CHAT = {
  system: chat.system, question: chat.question, typed: chat.typed, tokens: chat.tokens, texts: chat.texts, plain: chat.as_text,
  counted: data.model.typed ?? chat.as_special,
  prompt: chat.prompt.trim(), withTyped: chat.prompt.replace(chat.question, chat.typed).trim(),
  marks: chat.marks, typedPlain: tokens(chat.typed_plain), questionIds: tokens(chat.question_tokens),
  added: chat.added_tokens.map(([name, passes]) => ({ name: String(name), passes: Boolean(passes) })),
};
