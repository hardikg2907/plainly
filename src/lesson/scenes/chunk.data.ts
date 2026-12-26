import cuts from "../../data/chunk-cuts.json";
import table from "../../data/docs-table.json";
import { answered, data, rightScore, wordsSent } from "@/lib/search";

const PAGE = "refund-policy";
export const BODY = data.pages.find((p) => p.id === PAGE)!.body;
export const TINY = data.sets.tiny.chunks.filter((c) => c.page === PAGE).map((c) => c.text);
export const SCORE = { tiny: answered("tiny"), longer: { hits: cuts.cuts.find((c) => c.cut === "48 words" && !c.title)!.found, n: cuts.questions }, section: answered("section"), page: answered("page") };
export const SENT = { section: wordsSent("section"), page: wordsSent("page") };
export const RIGHT_SCORE = { section: rightScore("section"), joined: rightScore("joined") };
/** The question of the test set that names the earbuds. */
export const QUESTION = data.questions.find((q) => q.question.includes("opened the earbuds"))!.question;
/** One row of the price list, each value with its column name. */
export const ROW = table.columns.map((name, i) => [name, table.shown.row[i]!] as const);
/** The titles of the pages that are not lists of error codes: the ones in the long text. */
export const TITLES = data.pages.filter((p) => !p.id.startsWith("errors-")).map((p) => p.title);
