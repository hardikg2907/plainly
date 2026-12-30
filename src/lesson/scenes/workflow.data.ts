/** What the lesson on workflows reads from the stored runs. scripts/measure_workflow.py makes the file. */
import data from "../../data/workflow.json";

type Values = Record<string, string | number>;
interface Run { message: string; customer: string; calls: [tool: string, values: Values, state: "done" | "no" | "read"][]; answer: string; fields: { kind: string; order: string; item: string; pieces: number } | null; decision: { allowed: boolean; reason: string } | null }
type Pick = keyof typeof data.picks;
type Way = "agent-prompt" | "agent-code" | "steps-prompt" | "steps-code" | "steps-code-text";

export const PICKS = data.picks as unknown as Record<Pick, Run>;
/** The conditions. "code" or "prompt" says who applies the rule, and "text" says that code also writes the answer to an action. */
export const WAYS = data.ways as unknown as Record<Way, { right: number; shop: number; forbidden: number; twoWishes: number; calls: number; tokens: number; kinds: Record<string, [right: number, all: number]> }>;
export const COUNT = { messages: data.messages, rule: data.rule, twoWishes: data.twoWishes };
/** Forbidden actions of the free agent, by the action. */
export const BY_ACTION = data.byAction;
/** The messages that were right in only one of two conditions. */
export const ONLY = data.only;
/** The model as a judge: requests that the rules allow or forbid, and what it said. */
export const JUDGE = data.judge;
export const THINKING = data.thinking;
export const ROUTERS = data.routers;
/** One question for six help pages: one call, and three subagents with a lead. */
export const TEAM = data.team;

/** Messages of customers that only the build uses. */
export const MESSAGE = data.buildMessages;

/** The calculation by hand, only with input tokens. */
export const HAND = { start: 1000, page: 2000, short: 200, pages: 6, agents: 3, more: 500 };
const { start, page, short, pages, agents, more } = HAND;
const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
/** The calls of a team in which each subagent opens its pages in one reply. */
const team = (n: number, each: number) => ({ one: start + (start + each * page), subs: n * (start + (start + each * page)), lead: start + n * short, all: n * (start + (start + each * page)) + start + (start + n * short) });
export const ALONE = { last: start + pages * page, all: start + (start + pages * page), slow: sum(Array.from({ length: pages + 1 }, (_, i) => start + i * page)) };
export const GROUP = team(agents, pages / agents);
/** Both go on for one more step. */
export const LATER = { alone: ALONE.all + ALONE.last + more, group: GROUP.all + GROUP.lead + more };
/** The task for the reader: eight pages for four subagents. */
export const TASK = { pages: 8, agents: 4, ...team(4, 2) };

/** Published: one kind of team, a lead with subagents, against one agent, as right answers of 100. arXiv 2512.08296, version 3. */
export const STUDY = { finance: { alone: 34.9, team: 63.1, change: "+80.8%" }, planning: { alone: 56.8, team: 28.2, change: "−50.3%" } };
