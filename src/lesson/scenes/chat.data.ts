import { data } from "../../lib/search";
import written from "../../data/chat-rewrite.json";
import found from "../../data/chat-search.json";

const { pairs, topic } = found.groups;
const { P1a, P1b, T01, F01 } = found.examples;
const bodyOf = (id: string) => data.pages.find((p) => p.id === id)!.body;
const plain = (id: string) => bodyOf(id).replace(/## /g, "").replace(/\s+/g, " ").trim();

export const GROUPS = { pairs, topic };
export const EARBUDS = { messages: P1a.messages, page: P1a.page };
export const BUILD = { messages: P1b.messages, page: P1b.page };
export const NEPAL = T01.messages;
/** The first pages of vector search for the whole chat about the lamp, and the rank of the page that it needs. */
export const PULLED = { top: T01.whole.meaning_top3.map(([id]) => id as string), page: T01.page, rank: T01.whole.meaning };
export const SHORT = P1a.messages[2]!;
export const REWRITE = written.examples["P1a A 0 1"].rewrite;
export const BRASS = { page: F01.page, line: bodyOf(F01.page).split(/\n+/).find((l) => /brass/i.test(l))! };
export const PAGES = { countries: plain("countries"), lamp: plain("sku-4417") };
