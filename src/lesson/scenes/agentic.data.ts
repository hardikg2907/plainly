/** What the lesson on agentic search reads from the stored runs. scripts/measure_agentic.py makes the file. */
import data from "../../data/agentic.json";

interface Reply { text: string; calls: { name: string; input: Record<string, string> }[]; note?: string; in: number; out: number; seconds: number }
interface Run { question: string; replies: Reply[] }
type Pick = "two-01" | "two-10" | "two-11" | "two-13" | "one-04" | "one-11" | "one-13" | "one-19" | "one-29";

const picks = data.picks as unknown as Record<Pick, Run>;
/** The runs of the pictures, by who asks what. A run with a `note` was sent back by our code. */
export const RUNS = { nord: picks["two-01"], fjord: picks["two-11"], wren: picks["two-10"], brio: picks["two-13"], shipping: picks["one-04"], failed: picks["one-11"], session: picks["one-13"], late: picks["one-19"], ember: picks["one-29"] };
export const PAGES = data.pages;
/** Right answers, calls, input tokens and seconds of each way, for the 30 questions with one page and the 30 with two. */
export const TABLE = data.table;
/** What went wrong in the runs of the agent. */
export const EARLY = data.failures;
/** All 60 questions: the finished checks, asking every time, the rule in the system prompt, and this rule with the checks behind it. */
export const CHECKS = data.build;
export const ALWAYS = data.always;
export const RULED = data.rule;
export const BOTH = data.both;
/** One check alone, on the questions with two pages. */
export const SINGLE = data.single;
export const NORD = data.nord;
export const SHOP = data.shop;
export const HAND = data.hand;
/** The calculation by hand, in input tokens for one question. */
export const COST = { fixed: 400, easy: 2000, hard: 4000 };
/** 100 questions with 80 or 90 easy ones: all to the agent, or the easy ones to one fixed search. */
export const SUM = {
  all80: 80 * COST.easy + 20 * COST.hard, sorted80: 80 * COST.fixed + 20 * COST.hard,
  all90: 90 * COST.easy + 10 * COST.hard, sorted90: 90 * COST.fixed + 10 * COST.hard,
};
