import { expect, it } from "vitest";
import { lesson as measure } from "@/content/lessons/measure";
import { plain } from "@/lib/markup";
import { BAG, BAG_HIGH, BAG_LOW, END, MRR, PAIRS, SORTED, STROKES } from "./measure-deep.data";

const said = (id: string) => { const s = measure.steps.find((x) => x.id === id)!; return s.kind === "show" ? plain(s.beats.map((b) => b.say).join(" ")) : ""; };

it("draws the numbers that the text says", () => {
  expect(said("range")).toContain(`from ${BAG_LOW} of ${BAG.length} to ${BAG_HIGH} of ${BAG.length}`);
  expect(MRR.toFixed(2)).toBe("0.46");
  expect([PAIRS.filter((p) => !p.old && p.now).length, PAIRS.filter((p) => p.old && !p.now).length]).toEqual([8, 3]);
  // The middle of the sorted strokes is the range of the small example.
  expect([SORTED[END], SORTED[STROKES - 1 - END]]).toEqual([BAG_LOW, BAG_HIGH]);
});
