import alone from "@/data/rag-alone.json";
import counted from "@/data/rag-tokens.json";
import pages from "../../../public/data/rag_pages.json";

// Only plain values: the build keeps them and leaves the large files that they come from.
/** The window that the reader fills by hand. All of it is made up. */
export const WINDOW = 1000, RULES = 60, QUESTION = 20, ANSWER = 200;
export const ROOM = WINDOW - RULES - QUESTION - ANSWER;

/** As the text says them: to the hundred. */
export const BY_RULE = Math.round((counted.all.words * 1.35) / 100) * 100;
export const COUNTED = counted.all.tokens;
export const PER_WORD = { plain: counted.plain.tokens / counted.plain.words, codes: counted.codes.tokens / counted.codes.words };
export const MODEL = counted.model;

const codes = alone.rows.filter((r) => r.kind === "code");
export const ASKED = alone.rows.length;
export const CODES = codes.length;
export const AS_MODEL = codes.filter((r) => r.alone.includes("model number")).length;
const e781 = codes.find((r) => r.question.includes("E-781"))!;
export const E781 = { question: e781.question, answer: e781.alone, line: pages["Error codes, address book, list 3"].split("\n").find((l) => l.includes("E-781"))!.slice(2) };

const parcel = alone.rows.find((r) => r.question.startsWith("How heavy"))!;
const [right, wrong] = parcel.page.split(", though ");
export const PARCEL = { title: "Parcel size limits", question: parcel.question, right: right!, wrong: `though ${wrong}` };
/** The sentences of the help page: one parcel, a larger one, and a pickup point. */
export const RULE = pages["Parcel size limits"].split("\n").filter((l) => l && !l.startsWith("#")).flatMap((l) => l.split(/(?<=\.) /));
