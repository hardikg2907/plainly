import { describe, expect, it } from "vitest";
import { build, neighbours } from "./walk-map";

describe("the map of the index", () => {
  const { dots, long, short, start, top, landing, slow, one, few, many, close } = build();
  const [closest, second, third] = close;
  it("every point can be reached over the links", () => {
    const seen = new Set([0]), next = [0];
    while (next.length) for (const n of neighbours(next.pop()!, short)) if (!seen.has(n)) { seen.add(n); next.push(n); }
    expect(seen.size).toBe(dots.length);
    for (const i of dots.keys()) expect(neighbours(i, short).length).toBeGreaterThanOrEqual(3);
  });
  it("takes long steps on the upper layer, and then short ones on the lower layer", () => {
    expect(top.path[0]).toBe(start);
    expect(top.path.every((i) => dots[i]!.big)).toBe(true);
    expect(one.path[0]).toBe(landing);
    const length = (path: number[]) => path.slice(1).reduce((sum, b, i) => sum + Math.hypot(dots[b]!.x - dots[path[i]!]!.x, dots[b]!.y - dots[path[i]!]!.y), 0) / (path.length - 1);
    expect(length(top.path)).toBeGreaterThan(1.5 * length(one.path));
    expect(top.path.length + one.path.length).toBeLessThan(slow.path.length);
    expect(long.length).toBeLessThan(short.length);
  });
  it("one point is not enough: the walk stops, and no link leads from there to the closest point", () => {
    expect(one.list).toEqual([second]);
    expect(neighbours(second!, short)).not.toContain(closest);
  });
  it("a list of three finds the closest point, but never compares the third", () => {
    expect(few.list.slice(0, 2)).toEqual([closest, second]);
    expect(few.seen.has(third!)).toBe(false);
    for (const n of neighbours(third!, short)) expect(few.path).not.toContain(n);
  });
  it("a longer list finds all three, and compares more points", () => {
    expect(many.list.slice(0, 3)).toEqual([closest, second, third]);
    expect(many.seen.size).toBeGreaterThan(few.seen.size);
    expect(few.seen.size).toBeGreaterThan(one.seen.size);
  });
});
