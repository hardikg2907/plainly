import { readdirSync, readFileSync } from "node:fs";
import { extendTailwindMerge } from "tailwind-merge";
import { expect, it } from "vitest";
import { merge } from "./merge";

const full = extendTailwindMerge({ extend: { theme: { animate: ["fade", "fade-out", "pop-in", "pop-out", "drop-in", "rise-out", "slide-in", "slide-out", "quick", "under", "rise", "words", "from-right"] } } });
const CLASS = /^(?:-?[a-z][a-z0-9]*(?:-|\[)|[a-z[&*].*:|flex$|grid$|block$|hidden$|border$|relative$|absolute$|truncate$)/;
const src = new URL("../", import.meta.url).pathname;
/** Every text in quotes that looks like a list of classes. */
const lists = (file: string) => [...readFileSync(src + file, "utf8").replace(/data-slot="[^"]*"/g, "").matchAll(/"([\w[\]&(){}:;,.\-/%*>=!#+$~^'@ ]+)"/g)].map((m) => m[1]!).filter((s) => s.split(" ").every((w) => CLASS.test(w) || /^[a-z]+$/.test(w)) && CLASS.test(s) && !/sr-only| (?:and|or|of|to|the) /.test(s));
const files = readdirSync(src, { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".tsx") && !f.includes(".test."));

const wrongIn = (both: string) => {
  const mine = merge(both).split(" "), theirs = [...new Set(full(both).split(" "))];
  return mine.sort().join() === theirs.sort().join() ? [] : [`${both}: only here ${mine.filter((c) => !theirs.includes(c)).join(" ")}, only there ${theirs.filter((c) => !mine.includes(c)).join(" ")}`];
};
/** What stands before the last colon outside of brackets, such as `hover:`. */
const modifier = (c: string) => c.match(/^(?:(?:\[[^\]]*\]|\([^)]*\)|[^:[(])*:)*/)![0];

/** The full tailwind-merge drops the first of two equal classes, but only when it knows the class. */
const known = (c: string) => full(`${c} ${c}`) === c;
/** One class of each kind. Two classes are the same kind when each replaces the other. */
const kindsOf = (classes: string[]) => classes.reduce<string[]>((kinds, c) => (kinds.some((k) => full(`${k} ${c}`) === c && full(`${c} ${k}`) === k) ? kinds : [...kinds, c]), []);
/** All pairs are over two million. So each class meets one class of each kind, in both orders, and names that are not from Tailwind also meet each other. */
const pairsOf = (classes: string[]) => {
  const names = classes.filter((c) => !known(c));
  return [...kindsOf(classes.filter(known)).flatMap((kind) => classes.flatMap((c) => [[c, kind], [kind, c]])), ...names.flatMap((a) => names.map((b) => [a, b]))];
};

// Two classes can only replace each other when their modifiers are the same.
it("merges the classes of this site as the full tailwind-merge does", () => {
  const all = [...new Set(files.flatMap(lists))], classes = [...new Set(all.flatMap((l) => l.split(" ")))];
  expect(all.length).toBeGreaterThan(500);
  const wrong = all.flatMap((a, i) => wrongIn(`${a} ${all[(i + 1) % all.length]}`));
  for (const when of new Set(classes.map(modifier))) for (const pair of pairsOf(classes.filter((c) => modifier(c) === when))) wrong.push(...wrongIn(pair.join(" ")));
  expect([...new Set(wrong)].slice(0, 5)).toEqual([]);
}, 60_000);

it("keeps only the last value of a property that a class sets directly", () => {
  expect(merge("[--size:0.68em] [--dot:1em] [--size:0.46em]")).toBe("[--dot:1em] [--size:0.46em]");
  expect(merge("[--size:1em] hover:[--size:2em]")).toBe("[--size:1em] hover:[--size:2em]");
});
