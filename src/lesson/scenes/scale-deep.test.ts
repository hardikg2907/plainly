import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { scale } from "@/content/lessons/scale";
import walked from "@/data/scale-walk.json";

const { scores, near } = JSON.parse(readFileSync("public/data/scale_walk.json", "utf8")) as { scores: number[][]; near: number[][] };
const step = (id: string) => scale.steps.find((s) => s.id === id)!;

describe("the walk on the real pieces", () => {
  it("gives from the saved data what the lesson says", () => {
    const links = near.map(() => new Set<number>());
    near.forEach((list, i) => list.slice(0, 4).forEach((j) => { links[i]!.add(j); links[j]!.add(i); }));
    let found = 0;
    for (const score of scores) {
      const best = score.indexOf(Math.max(...score));
      for (let at = 0; at < near.length; at++) {
        let here = at;
        for (;;) {
          const better = [...links[here]!].reduce((a, b) => (score[b]! > score[a]! ? b : a), here);
          if (better === here) break;
          here = better;
        }
        found += here === best ? 1 : 0;
      }
    }
    expect((found / (scores.length * near.length)).toFixed(4)).toBe(walked.walk.find((r) => r.links === 4)!.found.toFixed(4));
  });
});

describe("the memory of an index", () => {
  it("is 32 GB for ten million pieces, and close to the size of a real file", () => {
    expect(step("memory-ask")).toMatchObject({ value: (10_000_000 * (768 * 4 + 16 * 2 * 4)) / 1e9 });
    const { file } = walked;
    expect(file.bytes / (file.pieces * (file.numbers * 4 + file.links * 2 * 4))).toBeCloseTo(1, 2);
  });
});
