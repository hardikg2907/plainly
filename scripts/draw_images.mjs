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

const mark = (size) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z"/></svg>`;
const icon = (size, part, radius = 0) => `<div style="width:${size}px;height:${size}px;border-radius:${radius}px;background:#1f4fe6;display:grid;place-content:center">${mark(size * part)}</div>`;
draw("icon-32.png", 32, 32, icon(32, 0.6, 8));
draw("icon-192.png", 192, 192, icon(192, 0.58, 44));
draw("icon-512.png", 512, 512, icon(512, 0.58, 116));
// These two are cut to a shape by the phone, so the blue square fills them.
draw("icon-maskable-512.png", 512, 512, icon(512, 0.46));
draw("apple-touch-icon.png", 180, 180, icon(180, 0.54));

const box = (x, y, w, text, fill = "none", line = "#6f8fdc") => `<rect x="${x - w / 2}" y="${y - 27}" width="${w}" height="54" rx="8" fill="${fill}" stroke="${line}" stroke-width="2"/><text x="${x}" y="${y + 7}" text-anchor="middle">${text}</text>`;
const path = (d) => `<path d="${d}" fill="none" stroke="#6f8fdc" stroke-width="2"/>`;
draw("share.png", 1200, 630, `
<style>
  @font-face{font-family:G;src:url(${font("geist/files/geist-latin-wght-normal.woff2")});font-weight:100 900}
  body{background:#0f1830;color:#fff;padding:64px 72px;font-family:G}
  text{font:600 20px G;fill:#fff}
</style>
<div style="display:flex;align-items:center;gap:16px;font:700 34px G;letter-spacing:-.02em">${icon(44, 0.58, 11)}Plainly</div>
<h1 style="font:700 60px/1.12 G;letter-spacing:-.028em;margin-top:34px;width:1056px">Learn how AI apps work from zero, and get ready for the interview.</h1>
<svg width="1056" height="190" viewBox="0 0 1056 190" style="position:absolute;left:72px;top:338px">
  ${path("M138 95C174 95 174 41 210 41")}${path("M138 95C174 95 174 149 210 149")}
  ${path("M402 41C438 41 438 95 474 95")}${path("M402 149C438 149 438 95 474 95")}
  ${path("M590 95H646")}${path("M762 95H818")}
  ${box(70, 95, 136, "Question")}${box(306, 41, 192, "Vector search")}${box(306, 149, 192, "Keyword search")}
  ${box(532, 95, 116, "Prompt", "#3a66f5", "#3a66f5")}${box(704, 95, 116, "Model")}${box(882, 95, 128, "Answer")}
</svg>
<p style="position:absolute;left:72px;bottom:44px;font:400 22px G;color:#a9b6d4">Free lessons in plain words. No account.</p>`);
rmSync(dir, { recursive: true });
