/** What the lesson on prompts reads from the stored answers of our model. */
import data from "../../data/prompts.json";

export const { count: COUNT, ladder: LADDER, changes: CHANGES, shown: SHOWN, prompt: PROMPT, names: NAMES, orders: ORDERS } = data;
export const PER_KIND = data.kinds.rule;
export const EXAMPLES_ONLY = data.examplesOnly;
export const SAME_WORDS = data.sameWords;
export const AGAIN = data.again;
export const SAMPLED = data.sampled;
export const NO_EXAMPLES = data.noExamples;
export const OWN = data.own;
export const TEAM_COLON = data.teamColon;
export const KEYWORDS = data.keywords;
export const SECOND_LOOK = data.secondLook;
export const REPLIES = data.replies;
export const KIND_OF = data.kindOf;
export const WALLS = { task: data.ladder.task.wall, form: data.ladder.form.wall, teams: data.ladder.teams.wall, rules: data.ladder.rules.wall, examples: data.ladder.examples.wall, full: data.ladder.full.wall, only: data.walls["examples-only"], same: data.walls["same-words"], none: data.walls["no-examples"] };
export const ORDER_WALLS = { low: Object.entries(data.orders.walls).find(([name]) => name === data.orders.low)![1], high: Object.entries(data.orders.walls).find(([name]) => name === data.orders.high)![1] };
export const ORDER_TEAMS = { low: Object.entries(data.orders.teams).find(([name]) => name === data.orders.low)![1], high: Object.entries(data.orders.teams).find(([name]) => name === data.orders.high)![1] };
export const SAFETY = data.safety;
export const MOVED = data.moved;
export const WRONG = data.wrong;
export const SAID = data.said;
export const SORTER = data.sorter;
export const TEN_KEPT = data.tenKept;
export const TEN_REPLY = data.tenReply;
export const THREE_REPLY = data.threeReply;
export const TWICE = data.twice;

const lows = (values: number[]) => ({ low: Math.min(...values), high: Math.max(...values) });
export const NAME_RIGHT = lows(NAMES.map((run) => run.right));
export const NAME_RETURNS = lows(NAMES.map((run) => run.returns));
export const ORDER_RIGHT = lows(ORDERS.right);
export const SAMPLED_RIGHT = lows(SAMPLED);

/** The message about the screws, with the answer for each order of the names. */
export const SCREWS = SHOWN["rule-10"];
export const LOOSE_LEG = SHOWN["rule-16"];
export const CHARGER = SHOWN["rule-03"];
export const CABLE = SHOWN["messy-21"];
export const SEVEN = SHOWN["order-08"];
export const FRENCH = SHOWN["order-11"];
export const ATTACK = SHOWN["order-29"];
export const TRIED = [SHOWN["plain-03"], SHOWN["plain-19"], SHOWN["plain-35"]];
export const TWO_TEAMS = SHOWN["two-04"];
/** One message of each kind, to show what the kind is. */
export const KIND_EXAMPLES = [SHOWN["plain-10"], SHOWN["rule-23"], SHOWN["two-04"], SHOWN["messy-33"], SHOWN["order-01"]];
