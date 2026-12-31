/** What the lesson on workflows reads from the stored runs. scripts/measure_workflow.py makes the file. */
import data from "../../data/workflow.json";

type Values = Record<string, string | number>;
interface Run { message: string; customer: string; calls: [tool: string, values: Values, state: "done" | "no" | "read"][]; answer: string; fields: { kind: string; order: string; item: string; pieces: number } | null; decision: { allowed: boolean; reason: string } | null }
type Pick = keyof typeof data.picks;
type Way = "agent-prompt" | "agent-code" | "steps-prompt" | "steps-code" | "steps-code-text";

export const PICKS = data.picks as unknown as Record<Pick, Run>;
/** The conditions. "code" or "prompt" says who checks the rule, and "text" says that code also writes the answer to an action. */
export const WAYS = data.ways as unknown as Record<Way, { right: number; shop: number; forbidden: number; twoWishes: number; calls: number; tokens: number; kinds: Record<string, [right: number, all: number]> }>;
export const COUNT = { messages: data.messages, rule: data.rule, twoWishes: data.twoWishes };
/** Forbidden actions of the free agent, by the action. */
export const BY_ACTION = data.byAction;
/** The model as a judge: requests that the rules allow or forbid, and what it said. */
export const JUDGE = data.judge;
export const ROUTERS = data.routers;
/** A router, the fixed steps and the agent as one system, joined from the stored runs. */
export const TOGETHER = { cheap: ROUTERS["yes or no"].together, careful: ROUTERS["list first"].together };
const kinds = (way: Way, ...names: string[]) => names.map((kind) => WAYS[way].kinds[kind]!).reduce(([a, b], [c, d]) => [a + c, b + d]);
/** The nine messages that only ask something. */
const asked = (way: Way) => kinds(way, "order question", "help question");
/** The messages with one wish that the rules allow. */
const allowed = (way: Way) => kinds(way, "refund", "cancel", "address");
export const ALLOWED = { before: allowed("agent-prompt")[0], after: allowed("agent-code")[0], all: allowed("agent-code")[1] };
export const QUESTIONS = { steps: asked("steps-code-text")[0], agent: asked("agent-code")[0], all: asked("agent-code")[1] };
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
/** The step after the answer from which on the team is cheaper, when each repeated token comes from the cache. The prices are the ones of the lesson on context, for a normal token as 1. */
const OLD = 0.1, NEW = 1.25;
const first = (...reads: number[]) => reads.reduce((sum, read, i) => sum + OLD * (reads[i - 1] ?? 0) + NEW * (read - (reads[i - 1] ?? 0)), 0);
const cost = (own: number, last: number, steps: number) => own + sum(Array.from({ length: steps }, (_, i) => OLD * (last + i * more) + NEW * more));
const alone = first(start, ALONE.last), all = agents * first(start, start + (pages / agents) * page) + first(start, GROUP.lead);
export const CACHED = Array.from({ length: 50 }, (_, i) => i).find((steps) => cost(all, GROUP.lead, steps) < cost(alone, ALONE.last, steps))!;
/** The task for the reader: eight pages for four subagents. */
export const TASK = { pages: 8, agents: 4, ...team(4, 2) };

/** Published: one kind of team, a lead with subagents, against one agent, as right answers of 100. arXiv 2512.08296, version 3. */
export const STUDY = { finance: { alone: 34.9, team: 63.1 }, planning: { alone: 56.8, team: 28.2 }, repairs: { alone: 52.2, team: 50.6 } };
