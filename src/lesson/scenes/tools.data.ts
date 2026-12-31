/** What the lesson on tool calling reads from the stored runs. scripts/measure_tools.py makes the file. */
import data from "../../data/tools.json";

type Call = { tool: string; input: Record<string, string>; result: string };
type Run = { customer: string; message: string; calls: Call[]; answer: string };
type Schema = { type: string; properties: Record<string, { type: string; description: string }>; required?: string[] };
export interface Definition { name: string; description: string; input_schema: Schema }

const runs = data.runs as unknown as Record<"open" | "checked" | "listed" | "ben" | "address" | "addressNoact", Run>;

export const DEFINITIONS = data.definitions as unknown as Definition[];
export const GET_ORDER = DEFINITIONS.find((d) => d.name === "get_order")!;
/** The tools of the runs in which no tool lists the orders. */
export const WITHOUT_LIST = DEFINITIONS.filter((d) => d.name !== "my_orders");
const start = data.promptStart.split("\n").filter(Boolean);
/** The start of the prompt as the program sends it to the model, with one of its tools. */
export const PROMPT_START = [...start.slice(0, start.indexOf("<tools>") + 1), "...", start.find((l) => l.includes('"name": "get_order"'))!, "..."];
export const SENTENCE = data.sentence;
/** The sentence that one set of runs leaves out. */
export const ATONCE = /When the rules[^.]+\./.exec(data.system)![0];
/** The description of the order number with a real number in it. */
export const EXAMPLE = data.example;

const round = (customer: string, order: string) => data.rounds.find((r) => r.customer === customer && r.input.order === order)!;
const EVA = "C-120", ANA = "C-101";
export const OWN = round(EVA, "D-73588");
export const FOREIGN = round(EVA, "D-48213");
/** Four stored rounds, by their question, for the stand-in of the build. */
export const REPLIES = Object.fromEntries([[OWN, round(ANA, "D-73588")], [round(ANA, "D-48213"), FOREIGN]].map(([own, none]) => [
  own!.message, { call: { name: "get_order", input: own!.input }, answers: { OWN: own!.answer, NONE: none!.answer } },
]));

export const RUNS = runs;
/** Eva’s answer with my_orders, up to the day. The rest tells the address, which that tool still sent. */
export const LISTED = RUNS.listed.answer.slice(0, RUNS.listed.answer.indexOf(" The address"));
export const SETS = data.sets;
export const REQUESTS = SETS.bare.requests;
export const LEAK = data.leak;
/** The number that the model wrote in each request when the description had no example. */
export const INVENTED = Object.keys(SETS.bare.numbers);
export const TOKENS = { row: data.tokens.row, seven: data.tokens.added["7"] };
/** The calculation by hand: tools, tokens of one definition, calls, and the tools of a year later. */
export const HAND = { tools: DEFINITIONS.length, each: 100, calls: 2, later: 60 };
/** Rows of the shop's database, with the name of the customer. */
export const ORDERS = data.orders;
