import { describe, expect, it } from "vitest";
import { lesson as model } from "@/content/lessons/model";
import { plain } from "@/lib/markup";
import { BELOW_ZERO, DIVIDED, DOUBTS, PICKS, RARE, RIGHT, SHARPEN, SOFT, SOFT_TOTAL, WHOLE } from "./model-deep.data";

const step = (id: string) => model.steps.find((s) => s.id === id)!;
/** Everything that a step says. */
const said = (id: string) => { const s = step(id); return s.kind === "show" ? plain(s.beats.map((b) => b.say).join(" ")) : ""; };
const has = (id: string, ...texts: (string | number)[]) => texts.forEach((t) => expect(said(id), `${id}: ${t}`).toContain(String(t)));

describe("the numbers in the pictures of the second half", () => {
  it("are the ones that the text says", () => {
    has("sharp", ...SHARPEN[1]!.map((r) => r.value), SHARPEN[2]![0]!.value);
    has("flat", ...SHARPEN[3]!.map((r) => r.value), ...SHARPEN[4]!.map((r) => r.value));
    has("scores", ...DIVIDED.map((d) => `${d.share}%`.replace("-", "−")));
    has("softmax", ...SOFT.slice(0, 2).map((s) => s.raised), SOFT_TOTAL, BELOW_ZERO[0]!.raised, `about ${SOFT[1]!.about}`);
    has("hot", RIGHT.cold, RIGHT.warm);
    has("rare", RARE.before, RARE.after, `${PICKS.be} times in ${PICKS.all}`, `${PICKS.outside} of the`);
    has("cut", RIGHT.cut, RIGHT.hot);
    has("sure", ...DOUBTS.map((d) => `${d.percent}%`));
    expect(step("sharp-ask")).toMatchObject({ value: parseFloat(SHARPEN[2]![1]!.value) });
    const results = SOFT.map((s) => +s.raised);
    expect(step("softmax-ask")).toMatchObject({ value: +((100 * results[0]!) / results.reduce((a, b) => a + b, 0)).toFixed(1) });
    expect(Math.round(parseFloat(WHOLE))).toBe(95);
  });
  it("come from the measured rows", async () => {
    const { default: deep } = await import("../../data/model-deep.json");
    for (const t of deep.sweep.totals) expect(deep.sweep.rows.filter((r) => r.filters === t.filters && r.T === t.T).reduce((n, r) => n + r.right, 0)).toBe(t.right);
  });
});
