import { expect, it } from "vitest";
import { grounded } from "@/content/lessons/grounded";
import { plain } from "@/lib/markup";
import { BY_QUESTION, COST, EVEN, HOUR, MOVED, N, OURS, PLACED, PRICE, QUOTES, STRICT, TOKENS, WINDOW } from "./grounded-deep.data";

const step = (id: string) => grounded.steps.find((s) => s.id === id)!;
/** Everything that a step says. */
const said = (id: string) => { const s = step(id); return s.kind === "show" ? plain(s.beats.map((b) => b.say).join(" ")) : ""; };
const num = (x: number) => x.toLocaleString("en-US");
const has = (id: string, ...texts: (string | number)[]) => texts.forEach((t) => expect(said(id), `${id}: ${t}`).toContain(String(t)));

it("the pictures of the second half draw the numbers that the text says", () => {
  has("trade", `${OURS.wrong} of ${N}`, STRICT.wrong, `${OURS.refusedOf} and ${STRICT.refusedOf}`, `${OURS.made} × ${PRICE} + ${OURS.refused} × 1 = ${COST.ours}`);
  has("price", `${STRICT.made} × ${PRICE} + ${STRICT.refused} × 1 = ${COST.strict}`, `= ${COST.oursEven}`, `= ${COST.strictEven}`, EVEN);
  expect(step("trade-ask")).toMatchObject({ value: COST.strict });
  has("match", QUOTES.exact, QUOTES.unquoted);
  has("long", num(TOKENS), num(WINDOW), `${HOUR.first} of`);
  has("moved", HOUR.sample, PLACED.first, PLACED.middle, PLACED.last, `${MOVED.middle.worse} got worse`);
  has("passed", `${QUOTES.passed} quotes passed`, `${QUOTES.passedWrong} were wrong`, QUOTES.example.quote, QUOTES.gluedExample);
  // The marks for each question add up to the totals that the text says.
  for (const place of ["first", "middle", "last"] as const) expect(BY_QUESTION.reduce((n, q) => n + q[place], 0)).toBe(PLACED[place]);
  expect(BY_QUESTION.filter((q) => q.middle < q.first)).toHaveLength(MOVED.middle.worse);
});
