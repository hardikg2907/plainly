import { expect, it } from "vitest";
import places from "../public/data/measure_places.json";
import saved from "../src/data/measure-ranges.json";
import { data, placeOf } from "../src/lib/search";

it("saved the places that the site computes, and ranges that hold their score", () => {
  expect(places.vector).toEqual(data.questions.map((_, i) => placeOf("meaning", i)));
  expect(places.plain).toEqual(data.questions.flatMap((q, i) => (q.kind === "plain" ? [placeOf("position", i)] : [])));
  expect(places.joined).toEqual(data.questions.map((_, i) => placeOf("position", i)));
  for (const [name, list] of Object.entries(places)) {
    const r = saved.ranges[name as keyof typeof places];
    expect(r.hits, name).toBe(list.filter((p) => p > 0 && p <= 3).length);
    expect(r.low).toBeLessThanOrEqual(r.hits / r.n);
    expect(r.high).toBeGreaterThanOrEqual(r.hits / r.n);
  }
});
