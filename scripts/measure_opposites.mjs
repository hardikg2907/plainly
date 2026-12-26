// Compares a sentence with its opposite in nearly the same words, and with the same meaning in other words.
// The sets were written before any score was seen. Needs Ollama with embeddinggemma. Run: node scripts/measure_opposites.mjs
import fs from "node:fs";
import path from "node:path";
const SETS = [
  ["My order has not arrived", "My order has arrived", "My parcel never showed up"],
  ["You can return opened earbuds", "You can not return opened earbuds", "Earbuds may be sent back after the box was unsealed"],
  ["The lamp is covered by the guarantee", "The lamp is not covered by the guarantee", "We repair or replace this light for free if it breaks"],
  ["Shipping is free", "Shipping is not free", "You pay nothing for delivery"],
  ["I can log in", "I can not log in", "Signing in to my account works"],
  ["The payment failed", "The payment succeeded", "Your card was declined"],
  ["The shop is open on Sunday", "The shop is closed on Sunday", "You can visit us at the weekend, on the last day too"],
  ["Cancel my subscription", "Do not cancel my subscription", "I want to stop paying every month"],
  ["The price went up", "The price went down", "It costs more than before"],
  ["The item is in stock", "The item is out of stock", "We have this product available now"],
  ["The desk is easy to assemble", "The desk is hard to assemble", "Putting this table together takes little effort"],
  ["Refunds are fast", "Refunds are slow", "You get your money back quickly"],
];
const res = await fetch("http://127.0.0.1:11434/api/embed", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ model: "embeddinggemma", input: SETS.flat().map((s) => `task: sentence similarity | query: ${s}`) }), signal: AbortSignal.timeout(90_000) });
if (!res.ok) throw new Error(`embed failed: ${res.status}`);
const { embeddings: v } = await res.json();
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0), cos = (a, b) => dot(a, b) / Math.sqrt(dot(a, a) * dot(b, b));
const sets = SETS.map(([text, opposite, same], i) => ({ text, opposite, same, toOpposite: +cos(v[3 * i], v[3 * i + 1]).toFixed(4), toSame: +cos(v[3 * i], v[3 * i + 2]).toFixed(4) }));
fs.writeFileSync(path.resolve(import.meta.dirname, "../src/data/opposites.json"), `${JSON.stringify({ model: "embeddinggemma", day: new Date().toISOString().slice(0, 10), sets }, null, 1)}\n`);
console.log(sets.filter((s) => s.toOpposite > s.toSame).length, "of", sets.length);
