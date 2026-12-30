/** What the lesson on context engineering reads from the stored answers. scripts/measure_context.py makes the file. */
import data from "../../data/context.json";

type Value = Record<string, string | number>;
/** A tool call, its values, its result, and if it changed the shop. */
type Done = [string, Value, string, boolean];
interface Run { line: string; calls: Done[] }
interface Act { chats: number; right: number; tokens: number; addresses: string[] }
interface Form { order_number: string; limits: string[] }

/** Ten requests: a second refund was asked for, was paid, or the customer read something false. */
export const CLEAR = data.clear;
/** The places of the requests, from 0, in which the customer read something false, and in which refund was called again. */
export const WHO = data.who;
export const AGAIN = data.again as unknown as { amounts: number[]; call: [string, Value, string]; answer: string };
export const PAID = data.paid as unknown as Run[];
/** Ana’s message, and the six calls that were made for it. */
export const MESSAGE = data.message;
export const SIX = (data.before as unknown as [string, Record<string, string>][]).map(([tool, input]) => ({ tool, input }));
/** 24 chats: in how many the order number is left after each summary, and after one summary of everything. */
export const NUMBER = data.number;
export const ONCE = data.once;
export const FIRST_DONE = data.firstDone;
export const WORDS = data.words;
/** Wishes that the fourth summary lost, without and with one more sentence in the prompt. */
export const GONE = data.gone;
/** What call 3 of Ana’s run gave back. */
export const TITLE = data.title;
/** What the first summary says about the refund, in the eight chats with "everything back, but not this order". */
export const TURNED = data.turned;
/** What the agent did in the chats with a new address. */
export const ACT = data.act as unknown as Record<"full" | "plain" | "copy" | "copydone" | "full-think" | "plain-think" | "copydone-think", Act>;
export const CHAT = data.chat as unknown as { first: string[]; asks: string[]; last: string; /** The first, the second and the last of four. */ summaries: [string, string, string]; /** What Ana reads after four summaries. */ lost: string };
export const WISH = data.wish;
export const FORM = data.form as { left: { chats: number; number: number; field: number; anywhere: number }[]; plain: number; wish: string; first: Form; last: Form; empty: { chats: number; empty: number } };
export const SUMMARY_READS = data.summaryReads;
export const PROMPT = data.prompt;
export const SIZES = data.sizes;
export const HAND = data.hand;
export const BILL = data.bill;
