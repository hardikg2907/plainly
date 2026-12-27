// The thoughts of the ten lessons of the first chapter, as JSON on stdout. measure_training.py --text runs it.
import { createServer } from "vite";

const root = new URL("..", import.meta.url).pathname;
const server = await createServer({ root, configFile: false, resolve: { alias: { "@": `${root}src` } }, logLevel: "error", server: { middlewareMode: true, hmr: false, watch: null }, appType: "custom" });
const { LESSONS } = await server.ssrLoadModule("/src/content/lessons/index.ts");
const { plain } = await server.ssrLoadModule("/src/lib/markup.ts");
const lessons = {};
for (const lesson of LESSONS.filter((l) => l.chapter === "search")) {
  const out = [];
  for (const step of lesson.steps) {
    for (const beat of step.beats ?? []) out.push(plain(beat.say));
    if (step.kind === "rest") out.push(plain(step.say));
    if (step.kind !== "build") for (const text of step.then ?? []) out.push(plain(text));
  }
  lessons[lesson.id] = out.join("\n");
}
await server.close();
process.stdout.write(JSON.stringify(lessons));
