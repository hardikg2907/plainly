/** `npm run new-lesson -- <id> <chapter> "<Title>"` makes the files of a lesson, with text that says TODO. */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const text = (s: string) => JSON.stringify(s);
const why = text("TODO: say why a beginner who picks this is wrong.");

function templates(id: string, chapter: string, title: string): Record<string, string> {
  const scene = `${id}Start`, component = scene[0]!.toUpperCase() + scene.slice(1);
  const show = (step: string, at: number) => `    { id: "${step}", kind: "show", title: "TODO: an idea", keep: "TODO: the main point", beats: [
      { say: "TODO: one thought.\\nTODO: what follows from it.", pic: "TODO: the picture in words", panel: scene("${scene}", ${at}) },
      { say: "TODO: the next thought.\\nTODO: what follows from it.", pic: "TODO: what changed in the picture", panel: scene("${scene}", ${at + 1}) },
    ] },\n`;
  const ask = (step: string) => `    { id: "${step}", kind: "choice", ask: "TODO: a question about the idea above?", options: ["TODO: the right option", "TODO: a wrong option", "TODO: another wrong option"], ok: 0,
      miss: { 1: ${why}, 2: ${why} }, hint: "TODO: a small push", then: ["TODO: what the answer shows"] },\n`;
  const options = (ok: number) => [0, 1, 2].map((n) => `      o("TODO: ${n === ok ? "the right option" : `wrong option ${n + 1}`}", ${why}),\n`).join("");
  return {
    [`src/content/lessons/${id}.ts`]: `import type { Lesson } from "../types";
import { scene } from "./scene";

export const lesson: Lesson = {
  id: "${id}", chapter: "${chapter}", title: ${text(title)}, line: "TODO: say in plain words what the reader learns here", minutes: 3, question: "${id}",
  see: "TODO: say in one line what the reader will see",
  steps: [
${show("first", 0)}${ask("checkfirst")}${show("second", 2)}${ask("checksecond")}${show("third", 4)}${ask("checkthird")}${show("whole", 6)}  ],
  links: [],
  sources: [],
};
`,
    [`src/content/questions/${id}.ts`]: `import type { Question } from "../types";

export const question: Question = {
  id: "${id}", topic: ${text(title)}, text: "TODO: write the interview question of this lesson, as it stands in docs/SYLLABUS.md?",
  followUp: { from: 0, more: [] },
  parts: [
    { name: "TODO: first part", text: "TODO: the first part of a strong answer." },
    { name: "TODO: second part", text: "TODO: the second part of a strong answer." },
  ],
  more: [],
};
`,
    [`src/content/checks/${id}.ts`]: `import { o } from "../case-option";
import type { Check } from "../types";

export const cases: Check[] = [
${Array.from({ length: 9 }, (_, i) => `    { id: "${id}-${i + 1}", ask: "TODO: case ${i + 1}?", ok: ${(i + Math.floor(i / 3)) % 3}, options: [\n${options((i + Math.floor(i / 3)) % 3)}    ] },\n`).join("")}];
`,
    [`src/content/follow/${id}.ts`]: `import type { Round } from "../types";

export const round: Round = [
${[1, 2, 0].map((ok, i) => `  {
    ask: "TODO: follow-up ${i + 1}?", ok: ${ok},
    options: [
${[0, 1, 2].map((n) => `      { text: "TODO: reply ${n + 1}", why: ${why} },\n`).join("")}    ],
    strong: "TODO: the strong reply. TODO: its reason.",
  },
`).join("")}];
`,
    [`src/lesson/scenes/${id}.names.ts`]: `import type { Named } from "@/content/types";

/** The scenes of this lesson, by the file that draws them. */
const SCENES = {
  ${id}: ["${scene}"],
} as const;
export default SCENES;

declare module "@/content/types" {
  interface Scenes extends Named<typeof SCENES> {}
}
`,
    [`src/lesson/scenes/${id}.tsx`]: `export function ${component}({ at }: { at: number }) {
  return <p>TODO: the picture at beat {at}</p>;
}
`,
  };
}

/** Writes nothing when anything is wrong. Returns the files that it made or changed. */
export function newLesson(root: string, id: string, chapter: string, title: string): string[] {
  const read = (path: string) => readFileSync(join(root, path), "utf8");
  if (!/^[a-z]+$/.test(id) || id === "index" || id === "scene") throw new Error(`The id "${id}" must be one word in small letters, such as "tokens".`);
  if (!title?.trim()) throw new Error("Give the lesson a title.");
  const chapters = [...read("src/content/lessons/index.ts").matchAll(/\{ id: "([a-z]+)", title:/g)].map((m) => m[1]!);
  if (!chapters.includes(chapter)) throw new Error(`There is no chapter "${chapter}". The chapters are: ${chapters.join(", ")}.`);
  const order = read("src/content/order.ts"), files = templates(id, chapter, title.trim());
  const taken = order.includes(`"${id}"`) ? "src/content/order.ts" : Object.keys(files).find((path) => existsSync(join(root, path)));
  if (taken) throw new Error(`The id "${id}" exists already, in ${taken}.`);
  files["src/content/order.ts"] = order.replace(/\n\];/, `\n  "${id}",\n];`);
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), content);
  }
  return Object.keys(files);
}

const next = (id: string) => `
Still to do:
  1. Read docs/TEACHING.md. Write the text in place of each TODO.
  2. Set the place of "${id}" in src/content/order.ts, as docs/SYLLABUS.md has it.
  3. Draw the lesson in SMALL and LARGE in src/components/figures.tsx.
  4. Add new words to src/content/words.ts, and new sources to docs/SOURCES.md.
  5. When the chapter has all its lessons, take it out of src/content/planned.ts and set ready: true in src/content/lessons/index.ts.
     Until then, the lesson opens only at /lesson/${id}, and no list shows it.
Run "npm test". It names what is missing.`;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [id = "", chapter = "", title = ""] = process.argv.slice(2);
  try {
    console.log(newLesson(fileURLToPath(new URL("..", import.meta.url)), id, chapter, title).join("\n"));
    console.log(next(id));
  } catch (e) {
    console.error(`${(e as Error).message}\nUse: npm run new-lesson -- <id> <chapter> "<Title>"`);
    process.exitCode = 1;
  }
}
