import { expect, it } from "vitest";
import { files, lessonMarkdown } from "./agents";
import { toHtml } from "./html";

it("reads each form that the Markdown files use", () => {
  expect(toHtml("## A \\[b\\] & c")).toBe("<h2>A [b] &amp; c</h2>");
  expect(toHtml("**Main point:** use `a < b`, [see](</x (1)>) and [more](https://example.com/a?b=1&c=2)")).toBe('<p><strong>Main point:</strong> use <code>a &lt; b</code>, <a href="/x (1)">see</a> and <a href="https://example.com/a?b=1&amp;c=2" rel="noopener noreferrer">more</a></p>');
  expect(toHtml("- a\n- b\n\n1. c\n2. d")).toBe("<ul><li>a</li><li>b</li></ul>\n<ol><li>c</li><li>d</li></ol>");
  expect(toHtml("| A | B |\n| --- | --- |\n| 1 \\| 2 | 3 |")).toBe("<table><thead><tr><th>A</th><th>B</th></tr></thead><tbody><tr><td>1 | 2</td><td>3</td></tr></tbody></table>");
  expect(toHtml("````\n<b>\n```\n# x\n````")).toBe("<pre><code>&lt;b&gt;\n```\n# x</code></pre>");
});

it("lets no address through that could run code or leave without a sign", () => {
  expect(toHtml("[x](javascript:alert(1)) [y](//evil.example)")).not.toContain("<a");
  expect(toHtml("<script>alert(1)</script>")).toBe("<p>&lt;script&gt;alert(1)&lt;/script&gt;</p>");
});

it("leaves no Markdown sign behind in any file", () => {
  for (const [name, markdown] of Object.entries(files("")).filter(([n]) => n.endsWith(".md"))) {
    const seen = toHtml(markdown).replace(/<pre>.*?<\/pre>|<code>.*?<\/code>/gs, "").replace(/<[^>]+>/g, " ");
    expect(seen, name).not.toMatch(/\*\*|\]\(|(^|\n)\s*(#{1,6}|\||>) /);
  }
});

it("keeps every sentence of a lesson", () => {
  const plain = (s: string) => s.replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const html = toHtml(lessonMarkdown("hybrid", "")).replace(/<[^>]+>/g, " ").replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&quot;", '"').replaceAll("&amp;", "&");
  const markdown = lessonMarkdown("hybrid", "").replace(/\]\((<[^>]+>|[^)\s]+)\)/g, "] ").replace(/^\| ---.*$/gm, "").replace(/^`{3,}\w*$/gm, "").replace(/^\d+\. /gm, "");
  expect(plain(html)).toBe(plain(markdown));
});
