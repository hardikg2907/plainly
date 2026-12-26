import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import { SHORT } from "@/lib/media";

const SRC = new URL(".", import.meta.url).pathname;
const read = (f: string) => readFileSync(join(SRC, f), "utf8");
const files = readdirSync(SRC, { recursive: true, encoding: "utf8" }).filter((f) => /\.(css|tsx?)$/.test(f) && !/\.test\.tsx?$/.test(f));

/** Font sizes that may hold a px value: the smallest text of the site, the smallest code inside a sentence, and a text field on a phone. */
const ALLOWED = ["components/rich-text.tsx: text-[max(0.85em,13px)]", "index.css: --smallest: max(0.875rem, 13px)", "index.css: font-size: max(1.0625rem, 16px)"];
/** `text-[17px]`, `font-size: 17px`, `font: 600 16px`, `--text-x: 17px`, `--smallest: 13px`, and `fontSize: 17` or "17px" in a style. A number in an svg is a unit of the drawing. */
const PX = /text-\[[^\]\s]*\dpx[^\]\s]*\]|(?:font-size|font|--text-[\w-]+|--smallest):[^;{}]*?\dpx\)?|fontSize:\s*(?:\d|["'`][^"'`]*\dpx)/g;
const found = (text: string) => text.match(PX) ?? [];

it("writes every font size in rem or em, so that it follows the size of the site", () => {
  expect(files.flatMap((f) => found(read(f)).map((m) => `${f}: ${m}`)).sort()).toEqual(ALLOWED);
});

it("sees a font size in px in each place where one can stand", () => {
  for (const s of ["max-[599px]:text-[17px]", ".a { font-size: 17px; }", "font: 600 16px sans-serif", "font-size: clamp(15px, 2vw, 20px)", "--text-big: 40px", "style={{ fontSize: 17 }}", 'fontSize: "17px"']) expect(found(s), s).toHaveLength(1);
  for (const s of ["max-[599px]:text-[1.0625rem]", "min-[900px]:text-sm", "fontSize={14}", "border-[1.5px]", "font-size: 1rem; padding: 4px"]) expect(found(s), s).toHaveLength(0);
});

it("sets the size of the site in one place", () => {
  const roots = files.filter((f) => f.endsWith(".css")).flatMap((f) => (read(f).match(/(?::root|html)[^{}]*\{[^{}]*font-size:[^;]*;/g) ?? []).map((rule) => `${f} ${rule}`));
  // One line for a laptop, and one for a phone with little height.
  expect(roots).toHaveLength(2);
  for (const rule of roots) expect(rule).toMatch(/^index\.css .*font-size: \d+(\.\d+)?%;/);
});

it("uses the same line between a low window and a normal one everywhere", () => {
  expect(read("index.css")).toContain(`@custom-variant short { @media ${SHORT} { @slot; } }`);
  expect(read("lesson/lesson.css")).toContain(`@media ${SHORT} {`);
});
