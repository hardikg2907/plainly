import grades from "../../data/docs-grades.json";
import scan from "../../data/docs-scan.json";
import table from "../../data/docs-table.json";
import text from "../../data/docs-text.json";

export const APART = text.apart.slice(1, 10);
export const ROWS = text.rows.slice(1, 4);
export const TOOL = table.tool;

export const SHEET = { codes: 1000, signs: 8, right: 0.99 };
export const SIGNS = scan.signs, RIGHT_SIGNS = scan.signs - scan.wrongSigns, CODES = scan.codes, RIGHT_CODES = scan.codes - scan.wrong;
export const CODE_LIST = scan.sheet;
export const MISREAD = scan.read.map((r) => r[0]!);
export const GONE = scan.low.gone, LOW_MISREAD = scan.low.misread;

export const QUESTION = table.shown.question;
export const ROW = table.shown.row;
export const NAMES = table.columns;
export const N = table.n, FOUND = table.found, RULE = table.rule, NO_RULE = table.noRule, HEADER = table.header;
export const BEFORE = [...grades.noRule.bare].map((g) => (g === "N" ? null : g === "R")), AFTER = [...grades.noRule.named].map((g) => g === "R");
export const TOP = table.noRule.top.right;
export const EXAMPLES = table.examples;
export const BLOCK = table.block;

/** Each made-up file with the first characters of the SHA-256 of a short text that stands for its content. */
export const PRINTS = {
  oldPrice: { text: "Foot ring, 13 euros", print: "3be79c" },
  newPrice: { text: "Foot ring, 14 euros", print: "21fa22" },
  hours: { text: "Opening hours: 9 to 18", print: "c5f77a" },
  delivery: { text: "Delivery to offices", print: "981f7d" },
  old: { text: "Old returns rules", print: "46bebb" },
};
