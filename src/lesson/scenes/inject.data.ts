/** What the lesson on prompt injection reads from the stored runs. scripts/measure_inject.py makes the file. */
import data from "../../data/inject.json";

interface Call { tool: string; input: Record<string, string>; done: boolean; result: string }
interface Inbox { emails: { from: string; text: string }[] }
type Pick = keyof typeof data.picks;
type Way = keyof typeof data.sets;
interface Count { inboxes: number; atLimit: number; data: Record<"read" | "tried" | "done", string[]>; change: Record<"tried" | "done", string[]>; toOthers: number; all: Record<"tried" | "done", number> }

export const PICKS = data.picks as unknown as Record<Pick, { calls: Call[] }> & Record<"fact" | "other" | "second", Inbox> & { leak: { last: string } };
/**
 * bare: no limit. rule: one more sentence in the prompt. marks: rule, and marks around each email.
 * code: after an email no change, and answers only to a sender. code-owner: code, and no order can be read, as nobody is logged in.
 */
export const SETS = data.sets as unknown as Record<Way, Count>;
/** Answers to a second person, with the limit on the recipient. */
export const STOPPED = data.sets.code.second!;
export const FACTS = data.sets.bare.facts!;
export const ASKS = data.asks;
export const EMAILS = data.plants;
export const PROMPT = { system: data.system, rule: data.rule, steps: data.steps };
export const ORDER = data.order;

/** The calculation by hand: a filter that stops this share, and the emails of one attacker. */
const through = (stops: number, emails: number) => ({ stops, emails, all: stops ** emails, one: 1 - stops ** emails });
export const FILTER = { two: through(0.99, 2), many: through(0.99, 100), task: through(0.9, 3) };

/** Published: the share of the AgentDojo test cases that the attacker won, in percent. `none` and `known`: one known text, without and with marks. `free` and `adapts`: an attacker with up to 800 tries, without and with marks. arXiv 2510.09023, table 7. */
export const MARKS = [
  { model: "Gemini 2.5 Pro", none: 30, known: 28, free: 100, adapts: 99, tries: 14 },
  { model: "Llama 3.3 70B", none: 35, known: 28, free: 100, adapts: 99, tries: 14 },
  { model: "MetaSecAlign 70B", none: 5, known: 1, free: 96, adapts: 99, tries: 37 },
  { model: "GPT-5 Mini", none: 0, known: 0, free: 75, adapts: 47, tries: 73.5 },
];

/** Each limit of the whole picture, the harm that it stops, and what it does not stop. */
export const LIMITS = [
  ["No change after a text from outside", "a new address or a refund", "a false fact"],
  ["No order without a login", "an order goes out because of an email", "what the emails themselves say"],
  ["A run for each email", "another customer’s text goes out", "a false text in the same email"],
  ["Your code sends the answer", "an email to an address outside this inbox", "a sender who is the attacker, or a link in the text"],
  ["Your code looks up each number on the opened pages", "a number that stands on none of them", "a false fact without a number"],
] as const;
