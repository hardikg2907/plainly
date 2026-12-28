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

// The same drawing as src/components/logo.tsx.
const mark = (size) => `<svg width="${size}" height="${size}" viewBox="0 0 32 32" fill="none"><circle cx="10" cy="16" r="4" fill="#fff"/><path d="M14 16h5M19 16c3 0 3-6 6-6M19 16c3 0 3 6 6 6" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>`;
const icon = (size, part, radius = 0) => `<div style="width:${size}px;height:${size}px;border-radius:${radius}px;background:#1f4fe6;display:grid;place-content:center">${mark(size * part)}</div>`;
draw("icon-32.png", 32, 32, icon(32, 1, 8));
draw("icon-192.png", 192, 192, icon(192, 1, 46));
draw("icon-512.png", 512, 512, icon(512, 1, 122));
// These two are cut to a shape by the phone, so the blue square fills them.
draw("icon-maskable-512.png", 512, 512, icon(512, 0.8));
draw("apple-touch-icon.png", 180, 180, icon(180, 0.92));

// The sentence of the first page, with its real numbers. Size, weight and thickness say how likely a word is, as in src/course/sentence.tsx.
const { start, next } = JSON.parse(readFileSync(`${root}src/data/sentence-first.json`, "utf8"));
const words = next.slice(0, 5), TOP = 330, STEP = 52, MIDDLE = TOP + 2 * STEP;
const paths = words.map(({ p }, i) => `<path d="M640 ${MIDDLE}C720 ${MIDDLE} 710 ${TOP + i * STEP} 800 ${TOP + i * STEP}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="${Math.max(2, p * 0.6)}"/>`).join("");
const said = words.map(({ w, p }, i) => `<text x="818" y="${TOP + i * STEP + 13}" font-size="${28 + 52 * Math.sqrt(p / 100)}" font-weight="${Math.round(250 + 660 * Math.sqrt(p / 100))}">${w}</text>`).join("");
draw("share.png", 1200, 630, `
<style>
  @font-face{font-family:A;src:url(${font("atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-wght-normal.woff2")});font-weight:200 800}
  body{background:#1f4fe6;color:#fff;padding:56px 72px;font-family:A}
  text{fill:#fff;letter-spacing:-.025em}
</style>
<div style="display:flex;align-items:center;gap:6px;font:700 34px A;letter-spacing:-.02em;margin-left:-10px">${mark(52)}Plainly</div>
<h1 style="font:700 76px/1 A;letter-spacing:-.035em;word-spacing:-.06em;margin-top:30px">Learn how AI apps work,<br>from zero</h1>
<svg width="1200" height="630" viewBox="0 0 1200 630" style="position:absolute;left:0;top:0">
  <text x="72" y="${MIDDLE + 16}" font-size="50" font-weight="700">${start}</text>
  <path d="M586 ${MIDDLE}H640" stroke="#a8bdff" stroke-width="3"/>${paths}<circle cx="640" cy="${MIDDLE}" r="14" fill="#fff"/>${said}
</svg>
<p style="position:absolute;left:72px;bottom:44px;font:400 24px A;color:#dbe4ff">Free lessons in plain words. No account.</p>`);
rmSync(dir, { recursive: true });
