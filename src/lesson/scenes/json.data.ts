/** What the lesson on structured output reads from the recorded answers. */
import data from "../../data/json.json";

const messages = new Map(data.messages.map((m) => [m.id, m]));
const text = (id: string) => messages.get(id)!.text;
type Run = keyof typeof data.runs;
const answer = (run: Run, id: string) => (data.runs[run] as unknown as Record<string, [string, string, number]>)[id]![0];
const shown = (run: Run, id: string) => ({ message: text(id), answer: answer(run, id) });

export const COUNTS = data.counts;
export const PROMPTS = data.prompts;

/** Four answers to "answer as JSON", all with sampling: one that parses, a code fence, a price as text, and the JSON twice. */
export const PARSES = shown("askedSampled", "full-06");
export const FENCED = shown("askedSampled", "full-01");
export const AS_TEXT = shown("askedSampled", "full-07");
export const TWICE = shown("askedSampled", "noprice-26");

/** The first token of the lamp message, asked for JSON, without and with the schema. */
const first = data.probabilities.first["full-01"];
export const FIRST = { fence: first.free["```"], brace: first.free["{"], masked: first.schema["{"], quoted: first.schema["{\""] };
/** A whole number that the message does not give: forty-five keyboards. */
export const KEYBOARD = shown("typed", "full-20");
export const NO_NUMBER = { ...shown("typed", "noorder-16"), nullable: answer("nullable", "noorder-16"), told: answer("told", "noorder-16") };
/** The start of the order number, for that message: a text, without and with null allowed. */
const order = data.probabilities.order;
export const OPENS = { free: order.free[" \""], nullable: order.schema[" \""] };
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
