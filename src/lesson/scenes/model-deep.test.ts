import { describe, expect, it } from "vitest";
import { model } from "@/content/lessons/model";
import scores from "../../../public/data/model_scores.json";
import deep from "../../data/model-deep.json";

const total = (filters: string, T: number) => deep.sweep.totals.find((r) => r.filters === filters && r.T === T)!;

describe("the measured numbers", () => {
  it("adds up the rows of the sweep", () => {
    for (const t of deep.sweep.totals) {
      const rows = deep.sweep.rows.filter((r) => r.filters === t.filters && r.T === t.T);
      expect([rows.reduce((n, r) => n + r.right, 0), rows.reduce((n, r) => n + r.of, 0)]).toEqual([t.right, t.of]);
    }
  });
  it("supports what the text says about the sweep", () => {
    expect(total("pure", 2).right).toBeLessThan(10);
    expect(deep.sweep.rows.filter((r) => r.filters === "pure" && r.T === 2 && r.right).map((r) => r.q)).toEqual(["What is the chemical symbol for gold?"]);
    expect(deep.sweep.rows.find((r) => r.filters === "pure" && r.T === 2 && r.q.includes("Nepal"))!.distinct).toBe(20);
    expect(total("cut", 2).right).toBeGreaterThan(total("pure", 2).right);
    expect(deep.sweep.sample.startsWith("Kath")).toBe(true);
  });
  it("gives the reader scores of real words, the likeliest first", () => {
    const list = Object.entries(scores);
    expect(list.slice(0, 3).map(([w]) => w)).toEqual(["be", "arrive", "ship"]);
    expect(list).toHaveLength(20);
    // The logarithm of a chance gives the chance back.
    expect(list.reduce((n, [, x]) => n + Math.exp(x), 0)).toBeCloseTo(deep.first.topMass, 2);
  });
  it("asks for the two results that the reader can calculate", () => {
    const ask = (id: string) => model.steps.find((s) => s.id === id)! as { value: number };
    expect([ask("sharp-ask").value, ask("softmax-ask").value]).toEqual([4.9, 66.5]);
  });
});
