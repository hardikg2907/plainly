// Draws the share image and the icons into public/. Run it again when the look changes:
//   CHROME_PATH=/path/to/chrome-headless-shell node scripts/draw_images.mjs
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const chrome = process.env.CHROME_PATH;
if (!chrome) throw new Error("Set CHROME_PATH to a chrome-headless-shell.");
const root = new URL("..", import.meta.url).pathname;
const font = (f) => `data:font/woff2;base64,${readFileSync(`${root}node_modules/@fontsource-variable/${f}`).toString("base64")}`;
const dir = mkdtempSync(join(tmpdir(), "plainly-"));

function draw(name, width, height, html) {
  const page = join(dir, "page.html");
  writeFileSync(page, `<!doctype html><meta charset="utf-8"><style>*{margin:0;box-sizing:border-box}body{width:${width}px;height:${height}px;overflow:hidden}</style>${html}`);
  execFileSync(chrome, ["--no-sandbox", "--hide-scrollbars", "--force-device-scale-factor=1", "--default-background-color=00000000", "--virtual-time-budget=2000", `--window-size=${width},${height}`, `--screenshot=${root}public/${name}`, `file://${page}`], { stdio: "ignore" });
}

const mark = (size) => `<svg width="${size}" height="${size}" viewBox="4 6 23 20"><circle cx="10" cy="16" r="4" fill="#f8f7f3"/><path d="M14 16h5M19 16c3 0 3-6 6-6M19 16c3 0 3 6 6 6" stroke="#f8f7f3" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>`;
const icon = (size, part, radius = 0) => `<div style="width:${size}px;height:${size}px;border-radius:${radius}px;background:#23211c;display:grid;place-content:center">${mark(size * part)}</div>`;
draw("icon-32.png", 32, 32, icon(32, 0.72, 8));
draw("icon-192.png", 192, 192, icon(192, 0.66, 44));
draw("icon-512.png", 512, 512, icon(512, 0.66, 116));
// These two are cut to a shape by the phone, so the dark square fills them.
draw("icon-maskable-512.png", 512, 512, icon(512, 0.5));
draw("apple-touch-icon.png", 180, 180, icon(180, 0.62));

const box = (x, y, w, text, fill = "#fff", line = "#23211c") => `<rect x="${x - w / 2}" y="${y - 27}" width="${w}" height="54" rx="14" fill="${fill}" stroke="${line}" stroke-width="2.2"/><text x="${x}" y="${y + 7}" text-anchor="middle">${text}</text>`;
const path = (d, line = "#23211c") => `<path d="${d}" fill="none" stroke="${line}" stroke-width="2.2"/>`;
draw("share.png", 1200, 630, `
<style>
  @font-face{font-family:S;src:url(${font("source-serif-4/files/source-serif-4-latin-opsz-normal.woff2")});font-weight:200 900}
  @font-face{font-family:I;src:url(${font("instrument-sans/files/instrument-sans-latin-wght-normal.woff2")});font-weight:400 700}
  body{background:#f8f7f3;color:#23211c;padding:64px 72px}
  text{font:500 20px I;fill:#23211c}
</style>
<p style="font:600 34px S">Plainly</p>
<h1 style="font:500 66px/1.12 S;letter-spacing:-.01em;margin-top:32px;width:1000px">Learn how AI apps work from zero, and get ready for the interview.</h1>
<svg width="1056" height="190" viewBox="0 0 1056 190" style="position:absolute;left:72px;top:338px">
  ${path("M138 95C174 95 174 41 210 41", "#1a6e8a")}${path("M138 95C174 95 174 149 210 149", "#a8640a")}
  ${path("M402 41C438 41 438 95 474 95", "#1a6e8a")}${path("M402 149C438 149 438 95 474 95", "#a8640a")}
  ${path("M590 95H646")}${path("M762 95H818")}
  ${box(70, 95, 136, "Question")}${box(306, 41, 192, "Vector search", "#dcedf2", "#1a6e8a")}${box(306, 149, 192, "Keyword search", "#f8e8cc", "#a8640a")}
  ${box(532, 95, 116, "Prompt")}${box(704, 95, 116, "Model")}${box(882, 95, 128, "Answer")}
</svg>
<p style="position:absolute;left:72px;bottom:44px;font:400 22px I;color:#66635a">Free lessons in plain words. No account.</p>`);
rmSync(dir, { recursive: true });
