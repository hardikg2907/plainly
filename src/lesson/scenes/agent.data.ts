/** What the lesson on agent loops reads from the stored runs. scripts/measure_agent.py makes the file. */
import data from "../../data/agent.json";

type Call = { tool: string; input: Record<string, string>; result: string };
interface Step { thought: string; text: string; calls: Call[]; in: number; out: number; seconds: number }
interface Run { customer: string; message: string; end: string; steps: Step[] }
type Pick = "packed" | "shipped" | "slow" | "stuck" | "lost" | "cut" | "again" | "empty" | "false" | "inside";

export const PICKS = data.picks as unknown as Record<Pick, Run>;
export const SETS = data.sets;
export const CHECK = data.check;
export const GOOD = data.good;
export const FORTY = data.forty;
/** The requests for a new address after "We do not know if the address changed". */
export const MOVES = data.moves;
/** Requests that reached the limit only without thinking, and only with it. */
export const PAIRS = data.pairs;
/** Answers with a fact that no tool gave, with the settings that the model comes with. */
export const INVENTED = data.invented;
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
/** The same with prompt caching at Anthropic's general prices: to save a part costs 1.25 times its price, and to read it again 0.1 times. */
const cached = (list: number[]) => sum(list.map((size, i) => (i ? list[i - 1]! * 0.1 + (size - list[i - 1]!) * 1.25 : size * 1.25)));
export const CACHED = { short: cached(READS.short), long: cached(READS.long) };
