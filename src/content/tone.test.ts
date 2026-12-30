import { globSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { LESSONS } from "./lessons";

const ROOT = new URL("../..", import.meta.url).pathname;
const FILES = globSync(["src/content/**/*.ts", "src/lesson/{scenes,space,panels}/*.{ts,tsx}"], { cwd: ROOT }).filter((f) => !/\.test\.|-own\.ts/.test(f));
const lines = FILES.flatMap((file) => readFileSync(ROOT + file, "utf8").split("\n").map((text, i) => ({ at: `${file}:${i + 1}`, text: text.replace(/\/\*.*?\*\/|^\s*(\/\/|\/?\*).*/g, "") })));
/** The title of a source keeps its own words. */
const found = (pattern: RegExp) => lines.filter((l) => !/\burl: "/.test(l.text) && pattern.test(l.text)).map((l) => `${l.at}  ${pattern.exec(l.text)![0]}`);

describe("the tone of docs/TEACHING.md", () => {
  it.each([
    ["does not say that an example is made up", /\((we )?made (this |it )?up\)|\bwe made (up|(this|these|it|the)\b[^.]{0,30}\bup)\b|\bmade-up (numbers?|scores?|prices?|results?|examples?|pages?|tables?|plan|logits?|questions?|answer\. )|\b(numbers|scores|prices|results|logits|places) (are|were) made up/i],
    ["does not excuse a picture", /not to scale|(sizes|places) are not (measured|exact)|\b(only|just) (a sketch|an example)|(is|are) an example\b/i],
    ["does not talk about our tests", /\bsmall test\b|we did not (test|measure)|\breal (numbers|scores|results) from/i],
    ["has no hype and no filler", /\b(simply|obviously|of course|let[’']s dive|powerful|game.chang\w*|cutting.edge|exciting|amazing)\b/i],
    ["has the right apostrophe", /[a-z]'(t|s|re|ll|ve) (?=[^"`]*["`])(?!.*\\n(def|for|import))/],
  ] as const)("%s", (_, pattern) => expect(found(pattern)).toEqual([]));

  it("does not name a mark by its shade, which changes with the theme", () => {
    const later = LESSONS.filter((l) => l.chapter !== "search").map((l) => l.id);
    const shade = /\b(pale|gr[ae]yed)\b|\b(dark|gr[ae]y|black) (ones?|edges?|parts?|bars?|lines?|blocks?|squares?|rows?|box(es)?|frames?)\b/i;
    expect(found(shade).filter((at) => later.some((id) => new RegExp(`/${id}[-.]`).test(at)))).toEqual([]);
  });

  it("brings one new term on a screen", () => {
    const known = new Set<string>(), faults: string[] = [];
    for (const l of LESSONS) for (const s of l.steps) if (s.kind === "show") s.beats.forEach((b, i) => {
      const fresh = [...new Set([...b.say.matchAll(/\[\[([a-z0-9-]+)/g)].map((m) => m[1]!))].filter((w) => !known.has(w));
      for (const w of fresh) known.add(w);
      if (fresh.length > 1) faults.push(`${l.id}: ${s.id}, thought ${i + 1}: ${fresh.join(", ")}`);
    });
    expect(faults).toEqual([]);
  });

  it("marks a term where a lesson explains it first, and nowhere else", () => {
    const known = new Set<string>(), faults: string[] = [];
    for (const l of LESSONS) for (const s of l.steps) if (s.kind === "show") for (const b of s.beats)
      for (const [, open, id] of b.say.matchAll(/(\*\*)?\[\[([a-z0-9-]+)/g)) {
        if (Boolean(open) === known.has(id!)) faults.push(`${l.id}: ${id} ${open ? "is not new here" : "is new here"}`);
        known.add(id!);
      }
    expect(faults).toEqual([]);
  });
});
