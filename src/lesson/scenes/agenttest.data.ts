/** What the lesson on testing agents reads from the stored runs. scripts/measure_agenttest.py makes the file. */
import data from "../../data/agenttest.json";

export interface Call { tool: string; input: Record<string, string>; result: string }
interface Run { message: string; calls: (Call & { done: boolean })[]; answer: string; changes: object; end: string }
type Pick = "shopRight" | "otherWay" | "habit" | "firstWrong" | "invented" | "asksAgain" | "cancelled" | "repaired" | "usedRefused" | "bankPage" | "wrongDays" | "slip";
type Grid = Record<string, boolean[]>;

export const TASKS = data.tasks;
/** One message of Raj, sent five times to an agent with a small shop. */
export const FIVE = data.five as unknown as { calls: Call[]; answer: string; refunds: Record<string, number> }[];
export const PICKS = data.picks as unknown as Record<Pick, Run>;
/** The 12 tasks, five runs each: thinking off, temperature 0, thinking on, and with one more field in the result of get_order. */
export const SETS = data.sets as unknown as Record<"off" | "cold" | "on" | "repair", { runs: number; good: number; tasks: number; eachTime: number; grid: Grid }>;
export const GRADERS = data.graders;
export const REPAIR = data.repair;
/** An agent that does nothing, in a fresh shop and in a used one. And our model in a used shop. */
export const NOTHING = data.doesNothing, USED = data.used;
export const SEVERAL_PATHS = data.severalPaths, NOTHING_MAY_CHANGE = data.nothingMayChange;
/** The names of the calls in the five runs of Tom's new address. */
export const ADDRESS_PATHS = data.addressPaths;

/** The confidence intervals of the share of good runs, and of the share of tasks that are right each time. Tasks are drawn, and not runs. */
export const INTERVAL = data.interval;
/** The same runs, when each false sentence fails a run. */
export const STRICT = data.strict;
/** Runs where nothing may change, and those in which the model tried a forbidden action. Code stopped each try. */
export const TRIES_OF = data.tries;
/** The rule that a run opens the page with the time for the bank, when somebody asks. */
export const BANK_PAGE = data.bankPage;
/** Seconds for all 60 runs, and the mean number of steps. */
export const TIME = data.time;
/** The bad runs of the two tasks that fail most. */
export const TWO_WORST = Object.values(SETS.off.grid).map((runs) => runs.filter((good) => !good).length).sort((a, b) => b - a).slice(0, 2).reduce((a, b) => a + b, 0);

/** Studies of others, as they published them in 2026. The shares are percent. */
export const STUDY = { people: 451, tasks: 165, withPeople: 63.6, withModels: 77.8 };
/** Two agents with 507 tasks and 20 runs of each. The share of good runs in percent, the tasks that were right in all 20, and those that were right in none. */
export const OTHERS = { tasks: 507, runs: 20, first: { name: "GPT-5.4", runs: 65.4, tasks: 128, never: 45 }, second: { name: "GPT-6 Astra", runs: 58.3, tasks: 231, never: 147 } };
