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
