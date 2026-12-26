import { expect, it } from "vitest";
import pieces from "../public/data/hybrid_chunks.json";
import saved from "../src/data/hybrid-typed.json";
import { data, placeOf, titleOf, tokens } from "../src/lib/search";

it("saved the same places for the codes as typed on the page as the site computes", () => {
  const rows = saved.typed.filter((r) => r.way === "written");
  const codes = data.questions.map((q, i) => ({ q, i })).filter(({ q }) => q.kind === "code");
  expect(rows.map((r) => [r.question, r.meaning, r.keyword, r.joined])).toEqual(codes.map(({ q, i }) => [q.question, placeOf("meaning", i), placeOf("keyword", i), placeOf("position", i)]));
});

it("gives the reader the words of each piece, cut as the site cuts them", () => {
  expect(Object.values(pieces)).toEqual(data.sets.section.chunks.map((c) => tokens(`${titleOf[c.page]} ${c.head ?? ""} ${c.text}`)));
});
