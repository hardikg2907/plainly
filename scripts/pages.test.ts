import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { EvaluatedModules } from "vite/module-runner";
import { expect, it } from "vitest";
import { write } from "../src/written";
import { lessonMarkdown, metaOf } from "./agents";
import { forget, head, kindOf, waits, weigh, withText } from "./pages";

const index = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const SITE = "https://example.com";

it.each(["/", "/course", "/chapter/basics", "/lesson/rag", "/follow/rag", "/check", "/progress", "/practice", "/interview", "/interview/rag", "/drills/two-models", "/build/help-centre", "/words"])("writes %s with its heading, and without a script", async (path) => {
  const html = await write(path);
  expect(html).toMatch(/<h1/);
  expect(html).not.toMatch(/<script|<template/);
});

it("writes each form of the menu, because the build knows no screen", async () => {
  const html = await write("/words");
  for (const form of ["on-large-menu", "on-small-menu", "Open the menu", "on-mac", "on-other"]) expect(html).toContain(form);
});

it("gives each page its own title, description and address", () => {
  const html = head(index, SITE, "/lesson/rag", metaOf("/lesson/rag"));
  expect(html).toContain("<title>RAG basics · Plainly</title>");
  expect(html).toContain('<link rel="canonical" href="https://example.com/lesson/rag" />');
  expect(html).toContain('<meta property="og:url" content="https://example.com/lesson/rag" />');
  expect(head(index, SITE, "/words/rag", metaOf("/words/rag"))).toContain('<link rel="canonical" href="https://example.com/words" />');
  const own = head(index, SITE, "/progress", metaOf("/progress"));
  expect(own).toContain('content="noindex"');
  expect(own).not.toContain("canonical");
});

it("writes signs in a title as text", () => {
  expect(head(index, SITE, "/x", { title: 'A "<b>" & $& more', description: "d" })).toContain("<title>A &quot;&lt;b>&quot; &amp; $&amp; more · Plainly</title>");
});

it("hides what depends on progress or on the day", () => {
  expect(["/", "/course", "/chapter/basics", "/check", "/lesson/rag", "/follow/rag", "/progress", "/practice", "/drills/two-models", "/words", "/words/rag", "/interview", "/interview/rag"].map(waits)).toEqual(["same", "main", "main", "main", "main", "main", "date", "text", "text", "same", "same", "text", "main"]);
});

it("puts the whole text into a lesson page, for a browser without scripts", () => {
  const page = withText(index, "/lesson/rag", lessonMarkdown("rag", ""));
  expect(page).toContain("Why the other options are wrong:");
  expect(page).not.toContain("Open the interactive");
  expect(page).toMatch(/<a href="\/lesson\/model">/);
  expect(page.match(/<noscript>/g)).toHaveLength(1);
  expect(withText(index, "/words", "# Words")).toBe(index);
});

it("knows the kind of each page", () => {
  expect(["/", "/course", "/chapter/basics", "/lesson/rag", "/follow/rag", "/practice", "/drills", "/drills/two-models", "/build/help-centre", "/words/rag", "/404", "/interview", "/interview/rag"].map(kindOf)).toEqual(["home", "course", "course", "lesson", "round", "practice", "practice", "drill", "project", "words", "other", "interview", "question"]);
});

it("stops the build for a page far over its limit, and names its files", () => {
  // Text that no zip can make shorter.
  const noise = (kb: number) => randomBytes(kb * 750).toString("base64");
  const size = (path: string, js: number, kb = 1) => ({ path, js, html: noise(kb), files: ["rag.js"] });
  const limits = { course: { js: 100, html: 5 }, lesson: { js: 100, html: 5 } };
  const { faults, lines } = weigh([size("/course", 90), size("/lesson/rag", 120), size("/lesson/embed", 90, 20)], limits);
  expect(lines).toHaveLength(4);
  expect(faults).toEqual(["lesson: 120.0 of 110 KB JavaScript (/lesson/rag)\n    rag.js", expect.stringMatching(/^lesson: 1\d\.\d of 10 KB HTML \(\/lesson\/embed\)$/)]);
  expect(weigh([size("/lesson/rag", 103, 6)], limits).faults).toEqual([]);
});

it("keeps only data between two pages, and no data that imports a part of the app", () => {
  const modules = new EvaluatedModules(), imports = { "/src/content/a.ts": ["/src/lib/search.ts"], "/src/lib/search.ts": [], "/src/lesson/scenes/a.data.ts": ["/src/content/a.ts"], "/src/content/b.ts": ["/src/lib/store.ts"], "/src/content/c.ts": ["/src/content/b.ts"], "/src/lib/store.ts": [], "/src/routes.ts": ["/src/content/a.ts"] };
  for (const [id, own] of Object.entries(imports)) own.forEach((i) => modules.ensureModule(id, id).imports.add(i));
  for (const id of Object.keys(imports)) modules.ensureModule(id, id);
  forget(modules);
  expect([...modules.idToModuleMap.keys()].sort()).toEqual(["/src/content/a.ts", "/src/lesson/scenes/a.data.ts", "/src/lib/search.ts"]);
});
