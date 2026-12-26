/** The pages that a reviewer reads: each thought next to its screens, and sheets with many screens in one image. */
import { rmSync, writeFileSync } from "node:fs";
import type { Browser, Page } from "playwright-core";
import type { Size } from "./rules.ts";
import type { Result } from "./walk.ts";

const escape = (s: string) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
const lines = (s: string) => escape(s).replaceAll("\n", "<br>");

function indexOf(name: string, results: Result[], sizes: Size[]) {
  // A run with wrong answers can have screens that the other run does not have, so the longest run gives the order.
  const keys: string[] = [];
  for (const r of [...results].sort((a, b) => b.screens.length - a.screens.length)) {
    r.screens.forEach((s, i) => { if (!keys.includes(s.key)) keys.splice(i ? keys.indexOf(r.screens[i - 1]!.key) + 1 : 0, 0, s.key); });
  }
  const rows = keys.map((key, n) => {
    const of = sizes.map((size) => results.find((r) => r.job.size.name === size.name)?.screens.find((s) => s.key === key));
    const s = of.find(Boolean)!;
    const images = sizes.map((size, i) => `<div style="width:${Math.min(size.width, 900)}px">${of[i] ? `<a href="${of[i].file}"><img loading="lazy" src="${of[i].file}" alt="${escape(`Screen ${n + 1} at ${size.name}`)}"></a>` : ""}</div>`).join("");
    return `<section><div class="words"><h2>${n + 1} · ${escape(s.step)}</h2><p>${lines(s.say)}</p>${s.pic ? `<p class="pic"><b>Picture:</b> ${lines(s.pic)}</p>` : ""}</div>${images}</section>`;
  });
  return `<!doctype html><html lang="en"><meta charset="utf-8"><title>${escape(name)}</title>
<style>body{font:16px/1.45 system-ui,sans-serif;margin:24px;color:#111;background:#fff}section{display:flex;gap:16px;align-items:flex-start;border-top:1px solid #bbb;padding:16px 0}.words{width:320px;flex:none}h2{font-size:14px;margin:0 0 8px;color:#555}.pic{color:#444}section>div:not(.words){flex:none}img{display:block;width:100%;border:1px solid #bbb}</style>
<h1>${escape(name)}</h1>${rows.join("\n")}</html>`;
}

/** Large enough to read every label: 6 desktop screens or 18 phone screens in one image. */
const sheetOf = (size: Size) => (size.width < 600 ? { columns: 6, wide: 340, count: 18 } : { columns: 2, wide: 900, count: 6 });

export async function report(browsers: Browser[], out: string, results: Result[], sizes: Size[]) {
  const names = [...new Set(results.map((r) => r.job.name))];
  await Promise.all(browsers.map(async (browser) => {
    const page = await browser.newPage({ viewport: { width: 1836, height: 600 } });
    for (let name = names.shift(); name; name = names.shift()) await write(page, name);
    await page.close();
  }));

  async function write(page: Page, name: string) {
    const mine = results.filter((r) => r.job.name === name);
    const folder = `${out}/${name}`;
    writeFileSync(`${folder}/index.html`, indexOf(name, mine, sizes));
    for (const { job: { size }, screens } of mine) for (let i = 0, { columns, wide, count } = sheetOf(size); i < screens.length; i += count) {
      const cells = screens.slice(i, i + count).map((s, k) => `<figure><figcaption>${i + k + 1} · ${escape(s.step)}</figcaption><img src="${s.file}" alt=""></figure>`).join("");
      // The page must be a file, or the browser does not let it read the images.
      writeFileSync(`${folder}/sheet.html`, `<!doctype html><meta charset="utf-8"><style>body{margin:12px;background:#888;display:grid;grid-template-columns:repeat(${columns},${wide}px);gap:12px;align-content:start;font:600 16px system-ui}figure{margin:0;background:#fff}figcaption{padding:4px 8px}img{display:block;width:100%}</style>${cells}`);
      await page.setViewportSize({ width: columns * (wide + 12) + 12, height: 600 });
      await page.goto(`file://${folder}/sheet.html`);
      await page.screenshot({ path: `${folder}/sheet-${size.name}-${String(i / count + 1).padStart(2, "0")}.png`, fullPage: true });
    }
    rmSync(`${folder}/sheet.html`, { force: true });
  }
}
