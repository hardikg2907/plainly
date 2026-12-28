/** What the pictures of the lesson on document extraction read from the recorded reads of the invoices. */
import data from "../../data/fields.json";

export const N = data.invoices;
export const SETS = data.sets;
export const LAYOUTS = data.layouts;
export const IMAGE = data.image;
export const TEXT = data.text;
export const CHECKS = data.checks;
export const WORST = data.worstLayout;
export const MISSING = data.missing;
export const NAMED = data.named;
export const LIKE = data.like;
export const WRONG_SUM = data.wrongSum;
export const CONFIDENCE = data.confidence;
export const AGAIN = data.again;
/** The same kind of sentence in the lesson on structured output. */
export const OTHER_JOB = data.otherJob;
export const TOKENS = data.tokens;
export const DECIMALS = data.decimals;
export const PROMPT = data.prompt;
/** How many wrong invoices each of the three sums found while the other two passed. */
export const ALONE = { line: data.alone.line.length, net: data.alone.net.length, total: data.alone.total.length };

/** One invoice with its printed values and the two reads of it. */
export const ONE = data.examples.c15;
export const NO_NUMBER = data.examples.m01;
export const REPAIRED = data.examples.w05;
export const THROUGH = data.examples.c01;

export const BOXES = data.pictures.boxes;
export const PER_INVOICE = data.pictures.perInvoice;
export const NO_DATE = data.pictures.noDate;
export const LEFT_EMPTY = data.pictures.leftEmpty;
export const LOOK_ALIKE = data.pictures.like;
export const SHOP = data.pictures.shop;
export const CHANCES = data.pictures.chances;
export const REPAIRED_FLAGS = data.pictures.repaired;

/* Examples that are not measured. Each picture says so with “say”. */
/** An invoice with a delivery cost, in cents. */
export const DELIVERY = { net: 10000, delivery: 800, tax: 2160, total: 12960 };
/** Where values of a document service stand on a scale from 0 to 100. A “false” one is a wrong value. */
export const SCORES: [at: number, right: boolean][] = [[8, false], [17, true], [26, false], [35, true], [44, true], [53, false], [62, true], [74, true], [80, false], [86, true], [92, false], [98, true]];
export const THRESHOLD = 70;
/** Requests of a batch, and the order in which their answers come back. */
export const BATCH = { sent: ["c01", "c02", "c03", "c04"], back: ["c03", "c01", "c04", "c02"] };
