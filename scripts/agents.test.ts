// @vitest-environment jsdom
import { existsSync, readFileSync } from "node:fs";
import { cleanup, render, waitFor } from "@testing-library/react";
import { createElement, type ComponentType, Suspense } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { PACK_FOR } from "@/build/pack";
import { DRILLS } from "@/content/drills";
import { CHAPTERS, LESSONS } from "@/content/lessons";
import { PROJECTS } from "@/content/projects";
import { WORDS } from "@/content/words";
import { ROUNDS } from "@/follow/rounds";
import Points from "@/lesson/panels/points";
import { plain } from "@/lib/markup";
import * as store from "@/lib/store";
import Check from "@/views/check";
import Drill from "@/views/drill";
import Follow from "@/views/follow";
import Course from "@/views/home";
import Lesson from "@/views/lesson";
import Practice from "@/views/practice";
import Progress from "@/views/progress";
import Project from "@/views/project";
import Words from "@/views/words";
import { files, lessonMarkdown, llmsTxt, metaOf, PATHS, SAME, sitemap } from "./agents";

globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} };
window.scrollTo = () => {};
// The words page scrolls to the chosen word, and jsdom has no layout.
Element.prototype.scrollIntoView ??= () => {};
afterEach(() => { cleanup(); store.replaceAll(store.empty()); });

const SITE = "https://example.com";
const all = { "": files(""), [SITE]: files(SITE) };
/** Markdown without the signs that the files add, so that it compares with the plain content. */
const bare = (s: string) => s.replace(/\\(?=[\\`*<[\]|_#>+.)-])/g, "").replaceAll("**", "").replaceAll("`", "");

describe("lessons as Markdown", () => {
  it.each(LESSONS.map((l) => [l.id, l] as const))("%s keeps every sentence", (id, lesson) => {
    const text = bare(lessonMarkdown(id, ""));
    const want = lesson.steps.flatMap((s) =>
      s.kind === "show" ? s.beats.flatMap((b) => [b.say, b.pic]) : [s.ask, s.hint, ...s.then, ...(s.kind === "choice" ? [...s.options, ...Object.values(s.miss)] : s.kind === "order" ? s.items : [])],
    );
    for (const line of want) expect(text).toContain(bare(plain(line)));
  });

  it("copies the made-up points of the panel", () => {
    const view = render(createElement(Points, { answered: true }));
    const cells = [...view.container.querySelectorAll("tbody tr")].flatMap((r) => [...r.children].map((c) => c.textContent!));
    const text = lessonMarkdown("hybrid", "");
    for (const cell of cells) for (const piece of cell.split("= ")) expect(text).toContain(piece);
  });
});

describe.each(Object.entries(all))("the files, with the site %j", (site, made) => {
  const markdown = Object.entries(made).filter(([name]) => /\.(md|txt)$/.test(name));

  it("has a file for every lesson, drill and project", () => {
    for (const name of [...LESSONS.map((l) => `lesson/${l.id}.md`), ...DRILLS.map((d) => `drills/${d.id}.md`), ...PROJECTS.map((p) => `build/${p.id}.md`), "words.md", "llms.txt", "llms-full.txt", "robots.txt"]) expect(made[name], name).toBeTruthy();
    expect("sitemap.xml" in made).toBe(site !== "");
  });

  it.each(markdown)("%s has no leftovers and skips no heading level", (_, text) => {
    // Python lists in the drills look like word marks.
    const prose = text.replace(/^(`{3,})[\s\S]*?^\1$/gm, "").replace(/`[^`\n]*`/g, "");
    expect(prose).not.toMatch(/\[\[|undefined(?!\w)|\bNaN\b|\[object Object\]/);
    let level = 0;
    for (const [hashes] of prose.matchAll(/^#+(?= )/gm)) {
      expect(hashes.length).toBeLessThanOrEqual(level + 1);
      level = hashes.length;
    }
  });

  it("links only to addresses that exist", () => {
    const known = new Set([...PATHS, ...Object.keys(SAME), ...Object.keys(made).map((f) => `/${f}`)]);
    const bad = Object.entries(made).flatMap(([name, text]) =>
      [...text.matchAll(/\]\(<?([^)>\s]+)|<loc>([^<]+)<\/loc>|^Sitemap: (\S+)/gm)]
        .map((m) => m[1] ?? m[2] ?? m[3]!)
        .filter((to) => (site && to.startsWith(site)) || !/^https?:/.test(to))
        .map((to) => (site && to.startsWith(site) ? to.slice(site.length) : to))
        .filter((to) => !known.has(to) && !existsSync(`public${to}`))
        .map((to) => `${name}: ${to}`));
    expect(bad).toEqual([]);
  });
});

it("keeps today's robot rules", () => {
  const today = readFileSync("public/robots.txt", "utf8");
  expect(all[""]["robots.txt"]).toBe(today);
  expect(all[SITE]["robots.txt"]).toBe(`${today.trimEnd()}\n\nSitemap: ${SITE}/sitemap.xml\n`);
});

it("says how many chapters are written", () => {
  const ready = CHAPTERS.filter((c) => c.ready).length;
  expect(llmsTxt("")).toContain(`${ready} chapter is written`);
  expect(llmsTxt("")).toContain(`${CHAPTERS.length - ready} chapters are planned`);
});

describe("page data", () => {
  it.each([...PATHS, ...Object.keys(SAME)])("%s", (path) => {
    const { title, description } = metaOf(path);
    expect(title).toBeTruthy();
    expect(description.length).toBeGreaterThanOrEqual(60);
    expect(description.length).toBeLessThanOrEqual(160);
    expect(description).not.toMatch(/\[\[|\*\*|`|undefined/);
  });

  it("lists every page once, with the rounds of the app", () => {
    expect(new Set(PATHS).size).toBe(PATHS.length);
    expect(PATHS.filter((p) => p.startsWith("/follow/")).sort()).toEqual(Object.keys(ROUNDS).map((id) => `/follow/${id}`).sort());
    expect(PACK_FOR.size).toBeGreaterThan(0);
  });

  it("marks the pages of one reader, and the copies", () => {
    for (const path of ["/check", "/progress", `/follow/${LESSONS[0]!.id}`]) expect(metaOf(path).robots).toBe("noindex");
    expect(metaOf(`/words/${WORDS[0]!.id}`).same).toBe("/words");
    expect(metaOf("/drills").same).toBe("/practice");
    expect(() => metaOf("/nothing")).toThrow();
  });

  const pages: [string, ComponentType<{ id: string }>, string][] = [
    ["/", Course, ""],
    ["/chapter/basics", Course, "basics"],
    ["/lesson/rag", Lesson, "rag"],
    ["/follow/rag", Follow, "rag"],
    ["/check", Check, ""],
    ["/progress", Progress, ""],
    ["/practice", Practice, ""],
    [`/drills/${DRILLS[0]!.id}`, Drill, DRILLS[0]!.id],
    [`/build/${PROJECTS[0]!.id}`, Project, PROJECTS[0]!.id],
    ["/words", Words, ""],
    [`/words/${WORDS[0]!.id}`, Words, WORDS[0]!.id],
  ];
  it.each(pages)("%s has the title that the page sets", async (path, View, id) => {
    document.title = "";
    render(createElement(Suspense, { fallback: null }, createElement(View, { id })));
    const { title } = metaOf(path);
    await waitFor(() => expect(document.title).toBe(title === "Plainly" ? title : `${title} · Plainly`));
  });
});

describe("the sitemap", () => {
  it("is well-formed XML with full addresses, without private pages and copies", () => {
    const xml = new DOMParser().parseFromString(sitemap(SITE), "application/xml");
    expect(xml.getElementsByTagName("parsererror")).toHaveLength(0);
    const urls = [...xml.getElementsByTagName("loc")].map((e) => e.textContent!);
    expect(urls).toContain(`${SITE}/lesson/rag`);
    expect(urls.every((u) => u.startsWith(`${SITE}/`))).toBe(true);
    for (const path of ["/check", "/progress", "/follow/rag", `/words/${WORDS[0]!.id}`, "/drills"]) expect(urls).not.toContain(SITE + path);
  });
  it("needs the address of the site", () => expect(() => sitemap("")).toThrow());
});
