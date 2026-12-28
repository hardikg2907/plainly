import model from "@/data/model.json";

/** The same question 50 times, without the page and with it. */
export const QUESTION = model.question;
export const RUNS = model.runs;
/** The columns of the picture. The second one holds the right answers. */
export const COLUMNS = ["30 days", "14 days", "7 days", "no number"] as const;
const of = (counts: Partial<Record<string, number>>) => COLUMNS.map((c) => counts[c] ?? 0);
export const WITHOUT = of(model.none);
export const WITH = of(model.page);
