import { readdirSync, readFileSync } from "node:fs";
import { extendTailwindMerge } from "tailwind-merge";
import { expect, it } from "vitest";
import { merge } from "./merge";

const full = extendTailwindMerge({ extend: { theme: { animate: ["fade", "fade-out", "pop-in", "pop-out", "drop-in", "rise-out", "slide-in", "slide-out", "quick", "under", "rise", "words", "from-right"] } } });
const CLASS = /^(?:-?[a-z][a-z0-9]*(?:-|\[)|[a-z[&*].*:|flex$|grid$|block$|hidden$|border$|relative$|absolute$|truncate$)/;
const src = new URL("../", import.meta.url).pathname;
/** Every text in quotes that looks like a list of classes. */
const lists = (file: string) => [...readFileSync(src + file, "utf8").replace(/data-slot="[^"]*"/g, "").matchAll(/"([\w[\]&(){}:;,.\-/%*>=!#+$~^'@ ]+)"/g)].map((m) => m[1]!).filter((s) => s.split(" ").every((w) => CLASS.test(w) || /^[a-z]+$/.test(w)) && CLASS.test(s) && !s.includes("sr-only"));
const files = readdirSync(src, { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".tsx") && !f.includes(".test."));

it("merges the classes of this site as the full tailwind-merge does", () => {
  const all = [...new Set(files.flatMap(lists))];
  expect(all.length).toBeGreaterThan(500);
  const wrong = new Set<string>();
  for (const a of all) for (const b of all) {
    const both = `${a} ${b}`, mine = merge(both).split(" "), theirs = [...new Set(full(both).split(" "))];
    if (mine.sort().join() !== theirs.sort().join()) wrong.add(`${both}: only here ${mine.filter((c) => !theirs.includes(c)).join(" ")}, only there ${theirs.filter((c) => !mine.includes(c)).join(" ")}`);
  }
  expect([...wrong].slice(0, 5)).toEqual([]);
}, 60_000);

it("keeps only the last value of a property that a class sets directly", () => {
  expect(merge("[--size:0.68em] [--dot:1em] [--size:0.46em]")).toBe("[--dot:1em] [--size:0.46em]");
  expect(merge("[--size:1em] hover:[--size:2em]")).toBe("[--size:1em] hover:[--size:2em]");
});
