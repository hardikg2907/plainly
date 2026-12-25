import { describe, expect, it } from "vitest";
import { afterOf, change, coins, effortOf, reranker, scale } from "./measured";
import { data, recall } from "./search";

describe("the measurements tell the story of the lessons", () => {
  it("an index is much faster than the exact search, and misses some", () => {
    const usual = effortOf(100);
    expect(scale.large.exactMs / usual.ms).toBeGreaterThan(20);
    expect(usual.compared).toBeLessThan(scale.large.pieces / 50);
    expect(usual.found).toBeGreaterThan(9);
    expect(usual.found).toBeLessThan(10);
  });
  it("looking further finds more and takes longer", () => {
    for (const key of ["found", "ms", "compared"] as const) {
      const row = scale.large.index.map((r) => r[key]);
      expect(row).toEqual([...row].sort((a, b) => a - b));
    }
  });
  it("the exact search takes about ten times longer for ten times the pieces", () => {
    expect(scale.large.pieces).toBe(10 * scale.small.pieces);
    const times = scale.large.exactMs / scale.small.exactMs;
    expect(times).toBeGreaterThan(8);
    expect(times).toBeLessThan(12.5);
  });
  it("a filter after the search leaves nearly nothing, and a filter in the search keeps all", () => {
    expect(afterOf(10).back).toBeLessThan(0.5);
    expect(afterOf(10).none).toBeGreaterThan(scale.filter.questions / 2);
    expect(scale.filter.own.back).toBe(scale.k);
  });
  it("joining moves eight codes up and three plain questions down", () => {
    expect(change("meaning", "position", "code")).toMatchObject({ better: 8, worse: 0 });
    expect(change("meaning", "position", "plain")).toMatchObject({ better: 0, worse: 3, before: recall("meaning", "plain").hits });
    expect([coins(3), coins(8)]).toEqual([4, 128]);
  });
  it("no reranker helps both groups", () => {
    for (const id of ["minilm", "mxbai"] as const) {
      expect(reranker(id).places).toHaveLength(data.questions.length);
      const plain = change("position", id, "plain"), code = change("position", id, "code");
      expect(plain.after > plain.before && code.after >= code.before, id).toBe(false);
    }
    expect(change("position", "minilm", "plain").after).toBe(recall("position", "plain").hits);
    expect(change("position", "mxbai", "code").after).toBeLessThan(recall("position", "code").hits);
  });
});
