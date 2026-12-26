import { describe, expect, it } from "vitest";
import { CHECKS } from "./all-checks";
import { QUESTIONS } from "./questions";

const all = Object.values(CHECKS).flat();

describe("the cases", () => {
  it("has nine for each question with a lesson, and no others", () => {
    const written = QUESTIONS.filter((q) => q.parts.length > 0).map((q) => q.id);
    expect(Object.keys(CHECKS).sort()).toEqual([...written].sort());
    for (const id of written) expect(CHECKS[id], id).toHaveLength(9);
  });

  it("has its own id for each case", () => {
    expect(new Set(all.map((c) => c.id)).size).toBe(all.length);
  });

  it.each(all.map((c) => [c.id, c] as const))("%s can be marked and explains every option", (_, c) => {
    expect([3, 4]).toContain(c.options.length);
    expect(c.options[c.ok]).toBeDefined();
    expect(new Set(c.options.map((o) => o.text)).size).toBe(c.options.length);
    for (const o of c.options) expect(o.why.length, o.text).toBeGreaterThan(20);
  });

  it("does not give the right option away by its length or its place", () => {
    const longest = all.filter((c) => c.options.every((o, i) => i === c.ok || o.text.length < c.options[c.ok]!.text.length));
    const shortest = all.filter((c) => c.options.every((o, i) => i === c.ok || o.text.length > c.options[c.ok]!.text.length));
    expect(longest.length, longest.map((c) => c.id).join()).toBeLessThanOrEqual(all.length / 3);
    expect(shortest.length, shortest.map((c) => c.id).join()).toBeLessThanOrEqual(all.length / 2);
    for (const place of [0, 1, 2]) expect(all.filter((c) => c.ok === place).length).toBeGreaterThan(all.length / 5);
    for (const [id, set] of Object.entries(CHECKS)) for (const from of [0, 3, 6]) expect(new Set(set.slice(from, from + 3).map((c) => c.ok)).size, `${id} ${from}`).toBeGreaterThan(1);
  });
});
