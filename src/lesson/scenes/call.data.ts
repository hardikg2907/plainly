/** What the lesson on one API call reads from the recorded replies. */
import data from "../../data/call.json";

type Usage = { input_tokens: number; cache_read_input_tokens?: number; cache_creation_input_tokens?: number; output_tokens: number };
type Part = { type: string; text?: string; thinking?: string };
type Reply = { content: Part[]; stop_reason: string; usage: Usage };

const replies = data.replies as Record<"cut" | "full" | "thinking", Reply>;
const chats = data.chats as Record<"short" | "pages", { system: string; calls: { history: Reply; alone: Reply }[] }>;

/** All tokens of the input. A reply counts the ones that came from a cache apart. */
const input = ({ usage }: Reply) => usage.input_tokens + (usage.cache_read_input_tokens ?? 0) + (usage.cache_creation_input_tokens ?? 0);
const sum = (numbers: number[]) => numbers.reduce((a, b) => a + b, 0);
/** A reply as the build reads it: the three fields, with the whole input in one of them. */
const kept = (reply: Reply) => ({ content: reply.content.map((part) => (part.thinking ? { type: part.type, thinking: `${part.thinking.slice(0, 120)}…` } : { type: part.type, text: part.text })), stop_reason: reply.stop_reason, usage: { input_tokens: input(reply), output_tokens: reply.usage.output_tokens } });
/** The text of the answer as the model wrote it. Its two stars mean bold, as in the text of a lesson. */
const answer = (reply: Reply) => reply.content.filter((part) => part.type === "text").map((part) => part.text).join("");

export const SYSTEM = data.system;
export const [INSTRUCTION] = data.system.split("\n") as [string];
export const PAGE = data.system.slice(INSTRUCTION.length).replace(/^#+ /gm, "").trim().replace(/\n+/g, " ");
export const QUESTION = data.question;
export const MODEL = data.model;
/** The name of the help page and its first sentence, for a picture that has no room for all of it. */
export const PAGE_TITLE = /^# (.+)$/m.exec(data.system)![1]!;
export const PAGE_START = /^[^#\n].*?\.(?= )/m.exec(data.system.slice(INSTRUCTION.length))![0];
export const LIMITS = data.limits;

export const CUT = answer(replies.cut);
export const FULL = answer(replies.full);
export const IN_TOKENS = input(replies.full);
export const CUT_TOKENS = replies.cut.usage.output_tokens;
export const FULL_TOKENS = replies.full.usage.output_tokens;
export const THOUGHT_TOKENS = replies.thinking.usage.output_tokens;

export const SHORT_SYSTEM = chats.short.system;
export const FIRST_TURN = data.turns[0]!;
export const HISTORY = chats.short.calls.map((call) => input(call.history));
export const ALONE = chats.short.calls.map((call) => input(call.alone));
export const HISTORY_SUM = sum(HISTORY);
export const ALONE_SUM = sum(ALONE);
const added = HISTORY.slice(1).map((tokens, i) => tokens - HISTORY[i]!);
export const ADDED_LOW = Math.min(...added);
export const ADDED_HIGH = Math.max(...added);
export const PAGED = chats.pages.calls.map((call) => input(call.history));
export const PAGED_SUM = sum(PAGED);
export const PAGED_ALONE_SUM = sum(chats.pages.calls.map((call) => input(call.alone)));
export const PAGE_COUNT = (chats.pages.system.match(/^# /gm) ?? []).length;

/** The last words of each answer that the small limit cut, in twelve questions of customers. */
export const CUT_ENDS = data.cuts.map(({ reply }) => reply as Reply).filter((reply) => reply.stop_reason === "max_tokens").map(answer);
export const CUT_COUNT = CUT_ENDS.length;
export const CUT_STOPS = CUT_ENDS.filter((text) => text.endsWith(".")).length;
/** The first words of the thinking, as the model wrote them. */
export const THOUGHT_START = replies.thinking.content[0]!.thinking!.replace(/\s+/g, " ").slice(0, 70);
/** The answer after the thinking, up to where its list begins. */
export const THOUGHT_ANSWER = answer(replies.thinking).split(":")[0]!;

/** Example prices, in euros for a million tokens. */
export const PRICE_IN = 1;
export const PRICE_OUT = 5;

export const BUILD_REPLIES = {
  cut_reply: kept(replies.cut),
  full_reply: kept(replies.full),
  thought_reply: kept(replies.thinking),
  chat: chats.short.calls.map(({ history }) => ({ stop_reason: history.stop_reason, usage: { input_tokens: input(history), output_tokens: history.usage.output_tokens } })),
};
