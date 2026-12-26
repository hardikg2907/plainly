import scan from "../../data/docs-scan.json";
import table from "../../data/docs-table.json";
import text from "../../data/docs-text.json";

/** A made-up page with two columns: the left one holds lines 0 and 2. */
export const LINES = [
  { text: "A company can pay", x: 50, y: 10 }, { text: "Our team builds", x: 300, y: 10 },
  { text: "within 21 days.", x: 50, y: 24 }, { text: "desks for 18 euros.", x: 300, y: 24 },
];
/** The two ways through those lines: across the page, and column after column. */
export const ACROSS = [0, 1, 2, 3], DOWN = [0, 2, 1, 3];

/** Two real lines of our guide, each cut where the right column begins. */
export const MIXED = text.mixed.lines.map((line) => {
  const at = line.search(/ (Companies|within 45)/);
  return [line.slice(0, at), line.slice(at + 1)] as const;
});
export const MIXED_ANSWER = text.mixed.answer, GUIDE_QUESTION = text.mixed.question;

export const NAMES = table.columns;
export const ROW = table.shown.row;
export const BLOCK = table.block;
export const PRICE_LIST = table.rows;
export const QUESTION = table.shown.question;
export const [WRONG, RIGHT] = [table.shown.bare, table.shown.named];

export const PAIRS = [["O", "letter O", "0", "digit 0"], ["I", "letter I", "1", "digit 1"], ["B", "letter B", "8", "digit 8"]] as const;
export const [PAPER, READ] = scan.read[0] as [string, string];
export const SHEET = scan.sheet.slice(0, 5).concat(scan.sheet.slice(-4));
