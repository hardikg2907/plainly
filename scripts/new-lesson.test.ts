import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { newLesson } from "./new-lesson";

let root = "";
beforeAll(() => {
  root = mkdtempSync(join(tmpdir(), "plainly-lesson-"));
  for (const path of ["src", "server", "api", "scripts", "public/data", "tsconfig.json", "vite.config.ts"]) cpSync(path, join(root, path), { recursive: true });
  symlinkSync(resolve("node_modules"), join(root, "node_modules"));
}, 60_000);
afterAll(() => rmSync(root, { recursive: true, force: true, maxRetries: 5 }), 60_000);

describe("new-lesson", () => {
  it("makes a lesson that passes the type check", () => {
    const made = newLesson(root, "madeup", "internals", "A \"made up\" lesson");
    expect(made).toContain("src/content/order.ts");
    expect(readFileSync(join(root, "src/content/order.ts"), "utf8")).toContain('  "madeup",\n];');
    try {
      execFileSync(join(root, "node_modules/.bin/tsc"), ["-p", root], { encoding: "utf8" });
    } catch (e) {
      throw new Error((e as { stdout: string }).stdout);
    }
  }, 60_000);

  it.each([["rag", "search", "exists already"], ["Two words", "search", "one word"], ["other", "nothing", "no chapter"]])("refuses %s in %s", (id, chapter, message) => {
    expect(() => newLesson(root, id, chapter, "A title")).toThrow(message);
  });
});
