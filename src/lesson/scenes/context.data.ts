/** What the lesson on context engineering reads from the stored answers. scripts/measure_context.py makes the file. */
import data from "../../data/context.json";

type Value = Record<string, string | number>;
/** A tool call, its values, its result, and if it changed the shop. */
type Done = [string, Value, string, boolean];
interface Run { message: string; calls: Done[]; answer: string; line?: string }
type Left = { chats: number; number: number; wish: number; turned: number; done: number };
interface Act { chats: number; right: number; tokens: number; addresses: string[] }

/** Ten requests: a second refund was asked for, was paid, or the customer read something false. */
export const CLEAR = data.clear;
export const AGAIN = data.again as unknown as Run[];
export const PAID = data.paid as unknown as Run[];
/** Ana’s message, and the six calls that were made for it, with their results. */
export const MESSAGE = data.message;
export const SIX = (data.before as unknown as [string, Value, string][]).map(([tool, input, result]) => ({ tool, input, result }));
/** For each summary in a row: in how many chats the order number, the wish and the finished action are left. */
export const LEFT = data.left as Record<"plain" | "once" | "keep" | "fields", Left[]>;
/** The plain summaries of the 12 chats that also have summaries with one more sentence in the prompt. */
export const FEW = data.plainOnFew as Left[];
export const KINDS = data.kinds;
export const WORDS = data.words;
/** What the agent did in the chats with a new address. */
export const ACT = data.act as unknown as Record<"full" | "plain" | "copy" | "copydone" | "full-think" | "plain-think" | "copydone-think", Act>;
export const CHAT = data.chat as unknown as { first: string[]; asks: string[]; last: string; summaries: string[]; lost: { calls: Done[]; answer: string }; kept: { calls: Done[]; answer: string } };
export const WISH = data.wish;
export const FORMS = data.forms;
export const FORM_WISH = data.formWish;
export const PROMPT = data.prompt;
export const SIZES = data.sizes;
export const HAND = data.hand;
export const BILL = data.bill;
