import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { lesson as scale } from "@/content/lessons/scale";
import walked from "@/data/scale-walk.json";
import { FOUND, LINKS, LISTS, ONE, TRAP, WALK } from "./scale-deep.data";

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
  it("is 16 GB for the chunks of the question, and close to the size of a real file", () => {
    expect(step("memory-ask")).toMatchObject({ value: (5_000_000 * (1536 * 2 + 16 * 2 * 4)) / 1e9 });
    const { file } = walked;
    expect(file.bytes / (file.pieces * (file.numbers * 4 + file.links * 2 * 4))).toBeCloseTo(1, 2);
  });
});

describe("the pictures", () => {
  it("draw walks over real links, and they stop where the words say", () => {
    const linked = new Set(LINKS.map(([a, b]) => `${a},${b}`));
    for (const { path } of [WALK, TRAP]) path.slice(1).forEach((b, i) => expect(linked.has([path[i]!, b].sort((x, y) => x - y).join(","))).toBe(true));
    expect(WALK.path.at(-1)).not.toBe(WALK.best);
    expect([LISTS[TRAP.path[0]!], LISTS[TRAP.path.at(-1)!], LISTS[TRAP.best]]).toEqual([true, true, false]);
  });
  it("show the numbers of the text", () => {
    const text = JSON.stringify(scale.steps);
    expect(text).toContain(`${ONE.toLocaleString("en-US")} bytes`);
    for (const n of [FOUND.listed, FOUND.ruled]) expect(text).toContain(`closest chunk in ${n} of 100`);
  });
});
