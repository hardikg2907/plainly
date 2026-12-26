import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import data from "@/data/grounded.json";
import kb from "@/data/grounded-keyboard.json";
import { titleOf } from "../titles.data";
import { BASE } from "./rag-base";
import { lesson as grounded } from "@/content/lessons/grounded";
import { plain } from "@/lib/markup";
import { BY_QUESTION, COST, EVEN, FORMAT, MOVED, OURS, PLACED, PRICE, QUOTES, REQUEST, STRICT, TOKENS, WINDOW } from "./grounded-deep.data";

const step = (id: string) => grounded.steps.find((s) => s.id === id)!;
/** Everything that a step says. */
const said = (id: string) => { const s = step(id); return s.kind === "show" ? plain(s.beats.map((b) => b.say).join(" ")) : ""; };
const num = (x: number) => x.toLocaleString("en-US");
const has = (id: string, ...texts: (string | number)[]) => texts.forEach((t) => expect(said(id), `${id}: ${t}`).toContain(String(t)));

it("the pictures of the second half draw the numbers that the text says", () => {
  has("trade", OURS.made, OURS.misread, STRICT.wrong, `${OURS.wrong} × ${PRICE} + ${OURS.refused} × 1 = ${num(COST.ours)}`);
  has("price", `${STRICT.wrong} × ${PRICE} + ${STRICT.refused} × 1 = ${num(COST.strict)}`, `= ${COST.oursEven}`, `= ${COST.strictEven}`, EVEN);
  expect(step("trade-ask")).toMatchObject({ value: COST.strict });
  has("format", FORMAT.rule, FORMAT.quote, FORMAT.fair);
  has("match", QUOTES.exact, QUOTES.unquoted);
  has("long", num(TOKENS), num(WINDOW), PLACED.first, PLACED.middle, PLACED.last);
  has("moved", `${MOVED.last.worse} got worse and ${MOVED.last.better} got better`);
  has("passed", `${QUOTES.passed} quotes passed`, `${QUOTES.passedWrong} were wrong`, QUOTES.example.quote, QUOTES.gluedExample);
  // The marks for each question add up to the totals that the text says.
  for (const place of ["first", "middle", "last"] as const) expect(BY_QUESTION.reduce((n, q) => n + q[place], 0)).toBe(PLACED[place]);
  // The request is the one that the record script sent for the first wrong answer.
  const script = readFileSync("scripts/record_grounded.mjs", "utf8");
  for (const text of [BASE, data.rules.strict.split(". ")[1]!]) expect(script).toContain(text);
  expect(REQUEST.reply).toBe(data.samples.keyboard);
  for (const title of REQUEST.pages) expect(data.questions.direct.find((q) => q.id === "keyboard")!.near.concat("refund-policy").map((id) => titleOf[id])).toContain(title);
  // The counts of the keyboard question are the ones in the text.
  expect(said("use")).toContain(`${kb.right.threeStrict} answers were right`);
  expect(said("use")).toContain(`${kb.right.oneStrict} were`);
  expect(BY_QUESTION.filter((q) => q.middle < q.first)).toHaveLength(MOVED.middle.worse);
});
