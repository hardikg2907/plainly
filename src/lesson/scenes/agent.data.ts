/** What the lesson on agent loops reads from the stored runs. scripts/measure_agent.py makes the file. */
import data from "../../data/agent.json";

type Call = { tool: string; input: Record<string, string>; result: string };
interface Step { thought: string; text: string; calls: Call[]; out: number; seconds: number }
interface Run { customer: string; message: string; end: string; steps: Step[] }
type Pick = "packed" | "shipped" | "slow" | "stuck" | "lost" | "again" | "empty" | "false" | "inside";

export const PICKS = data.picks as unknown as Record<Pick, Run>;
export const SETS = data.sets;
export const CHECK = data.check;
export const GOOD = data.good;
export const FORTY = data.forty;
/** Ten searches of one run, and no two are equal. */
export const QUERIES = data.queries;
/** The calls of a right run that opens one page twice. */
export const TWICE = data.twice as unknown as { tool: string; input: Record<string, string> }[];
/** What was broken for the requests with a broken tool, and for how many of them. */
export const BROKEN = data.broken;
/** For each call of the slow run: did its result come for the first time? */
export const FRESH = data.fresh;
/** The requests for a new address after "We do not know if the address changed". */
export const MOVES = data.moves;
/** The sets with thinking off and temperature 0, one for each text of the broken tool. */
export const TEXTS = [SETS.empty, SETS.error, SETS.timeout, SETS.again, SETS.stop, SETS.facts, SETS.unknown];
/** The calculation by hand: the first step, what each step adds, and two lengths of a run. */
export const HAND = { start: 1000, more: 500, steps: 5, later: 10 };
const { start, more } = HAND;
const sizes = (steps: number) => Array.from({ length: steps }, (_, i) => start + i * more);
/** What each step reads. */
export const READS = { short: sizes(HAND.steps), long: sizes(HAND.later) };
const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
export const TOTAL = { short: sum(READS.short), long: sum(READS.long) };
