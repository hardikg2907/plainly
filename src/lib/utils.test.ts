import { readdirSync, readFileSync } from "node:fs";
import { twMerge } from "tailwind-merge";
import { expect, it } from "vitest";
import { cn } from "./utils";

const files = readdirSync("src", { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".tsx") && !f.includes(".test."));
const inside = (f: string) => [...readFileSync(`src/${f}`, "utf8").matchAll(/"([^"\n]*)"|`([^`$\n]*)`/g)].map((m) => (m[1] ?? m[2]!).trim()).filter((s) => /^[a-z[&*-]/.test(s) && !/[A-Z.,?!]( |$)|^\.|\/\w+\/|=>/.test(s));
const all = [...new Set(files.flatMap(inside))];
/** The class strings of the components that take a class from their caller. */
const bases = [...new Set(files.filter((f) => /^components\/(ui\/|page|practise)/.test(f)).flatMap(inside))].filter((s) => s.includes(" "));
const words = (s: string) => new Set(s.split(" "));

// A failure here means that a new class needs a line in the table of utils.ts.
it("keeps and drops the same classes as the full tailwind-merge", () => {
  expect(bases.length).toBeGreaterThan(20);
  const wrong = new Set<string>();
  for (const base of bases) for (const extra of all) {
    const here = words(cn(base, extra)), full = words(twMerge(base, extra));
    for (const c of here) if (!full.has(c)) wrong.add(`must drop ${c} before "${extra}"`);
    // The full table does not know the names of our own animations, so it keeps two of them.
    for (const c of full) if (!here.has(c) && !c.includes("animate-")) wrong.add(`must keep ${c} before "${extra}"`);
  }
  expect([...wrong].slice(0, 20)).toEqual([]);
});
