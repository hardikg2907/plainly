import { describe, expect, it } from "vitest";
import { build } from "./walk-map";

describe("the map of the index", () => {
  const { dots, long, short, start, top, low, close, missed } = build();
  const teal = new Set([...top.seen, ...low.seen]);
  it("goes from the thin map to the closest point", () => {
    expect(top.path[0]).toBe(start);
    expect(top.path.every((i) => dots[i]!.big)).toBe(true);
    expect(low.path[0]).toBe(top.path.at(-1));
    expect(low.path.at(-1)).toBe(close[0]);
    expect(top.path.length).toBeGreaterThan(2);
    expect(low.path.length).toBeGreaterThan(2);
  });
  it("compares only a small part of the points", () => expect(teal.size).toBeLessThan(dots.length / 3));
  it("misses a close point, because no point that it met has a link to it", () => {
    expect(close.indexOf(missed)).toBeLessThan(4);
    expect(teal.has(missed)).toBe(false);
    for (const l of [...long, ...short]) if (l.includes(missed)) expect(l.some((i) => teal.has(i))).toBe(false);
  });
});
