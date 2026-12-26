import deep from "@/data/chunk-deep.json";
import { data, rightScore } from "@/lib/search";

const page = data.pages.find((p) => p.id === "refund-policy")!;
const short = deep.long.find((r) => r.filler_words === 1000)!, long = deep.long.at(-1)!;

export const TOPICS = data.sets.section.chunks.filter((c) => c.page === page.id).map((c) => c.head!);
export const SECTIONS = deep.sections.map(({ sections, cos, top3 }) => ({ sections, cos, top3 }));
export const QUESTIONS = deep.questions;
/** The right section with its page title, as search saves it. */
export const TITLED = rightScore("section"), WHOLE_PAGE = rightScore("page");
export const FACT = deep.fact;
export const ASKED = deep.question;
export const ERROR = deep.error;
/** The sentence of the refund page that says the same as the new last sentence. */
export const RULE = data.sets.section.chunks.filter((c) => c.page === page.id).flatMap((c) => c.text.split(/(?<=\.) /)).find((s) => s.includes("earbuds"))!;
export const LIMIT = long.tokens;
/** How much of the long text the model reads, with as many tokens for each word as in the shorter one. */
export const READ = long.tokens / ((long.filler_words * short.tokens) / short.filler_words);
export const SHORT = { words: short.filler_words, with: short.q_end, without: short.q_without };
