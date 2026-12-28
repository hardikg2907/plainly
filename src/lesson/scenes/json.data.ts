/** What the lesson on structured output reads from the recorded answers. */
import data from "../../data/json.json";

const messages = new Map(data.messages.map((m) => [m.id, m]));
const text = (id: string) => messages.get(id)!.text;
type Run = keyof typeof data.runs;
const answer = (run: Run, id: string) => (data.runs[run] as unknown as Record<string, [string, string, number]>)[id]![0];
const shown = (run: Run, id: string) => ({ message: text(id), answer: answer(run, id) });

export const COUNTS = data.counts;
export const PROMPTS = data.prompts;

/** Four answers to "answer as JSON" from an earlier sampled run, which the counts leave out: one that parses, a code fence, a price as text, and the JSON twice. */
const seen = (id: keyof typeof data.seen) => ({ message: text(id), answer: data.seen[id] });
export const PARSES = seen("full-06");
export const FENCED = seen("full-01");
export const AS_TEXT = seen("full-07");
export const TWICE = seen("noprice-26");

/** The first token of the lamp message, asked for JSON, without and with the schema. */
const first = data.probabilities.first["full-01"];
export const FIRST = { fence: first.free["```"], brace: first.free["{"], masked: first.schema["{"], quoted: first.schema["{\""] };
/** A whole number that the message does not give: forty-five keyboards. */
export const KEYBOARD = shown("typed", "full-20");
export const NO_NUMBER = { ...shown("typed", "noorder-16"), nullable: answer("nullable", "noorder-16"), told: answer("told", "noorder-16") };
/** The start of the order number, for that message: a text, without and with null allowed. */
const order = data.probabilities.order;
export const OPENS = { free: order.free[" \""], nullable: order.schema[" \""], nullFree: order.free[" null"], nullNullable: order.schema[" null"] };
export const WHOLE = shown("told", "full-02");
export const CUT = shown("cut", "full-02");
export const CASE = { message: data.cases[0]!.text, allowedFirst: data.decide.allowedFirst["cost-01"], reasonFirst: data.decide.reasonFirst["cost-01"] };
/** A total that the model took as the price of one, at the first try and at the second. */
export const TOTAL = { ...shown("told", "calc-01"), again: data.retries.told["calc-01"][1] };
export const WRONG_BUT_POSSIBLE = text("calc-03");
/** A question on dates whose reason counts the days wrong. */
const dates = data.cases.find((c) => c.id === "days-28")!;
const dated = data.decide.reasonFirst["days-28"];
export const DATES = { message: dates.text, answer: dated, days: dates.n, said: Number(/(\d+) days ago/.exec(dated)![1]) };
/** The model's second answer for the keyboard, with what the check had found. */
export const AGAIN = { problem: data.retries.told["full-20"][0]!, answer: data.retries.told["full-20"][1]! };
/** An answer that passes both checks, and still does not say what the message says. */
export const WRONG_BUT_POSSIBLE_ANSWER = answer("told", "calc-03");
/** The input tokens of one message, without and with the schema. */
const input = (run: Run) => (data.runs[run] as unknown as Record<string, [string, string, number]>)["full-01"]![2];
export const SEEN = { without: input("only"), with: input("typed") };

/** The rows of the shop's table that the pictures show. */
const orders = data.orders as unknown as Record<string, { customer: string; things: Record<string, [number, number]> }>;
export const ROWS = ["D-51077", "D-73588", "D-38847", "D-84417"].map((order) => {
  const { customer, things } = orders[order]!;
  const [item, [bought, price]] = Object.entries(things)[0]!;
  return { order, customer, item, bought, price };
});
