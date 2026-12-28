/** `npm run new-lesson -- <id> <chapter> "<Title>"` makes the files of a lesson, with text that says TODO. */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const text = (s: string) => JSON.stringify(s);
const why = text("TODO: say why a beginner who picks this is wrong.");

function templates(id: string, chapter: string, title: string): Record<string, string> {
  const scene = `${id}Start`, component = scene[0]!.toUpperCase() + scene.slice(1);
  let at = 0;
  const panel = () => `panel: scene("${scene}", ${at++})`;
  const beat = (say: string, more: string) => `      { say: "TODO: ${say}", pic: "TODO: the same change in words, for this picture.", ${more} },\n`;
  const show = (step: string, title: string, first: string, second: string, more = [panel(), panel()]) =>
    `    { id: "${step}", kind: "show", title: "TODO: ${title}", keep: "TODO: the main point of this step, in one sentence.", beats: [\n${beat(first, more[0]!)}${beat(second, more[1]!)}    ] },\n`;
  const choice = (step: string, ask: string) =>
    `    { id: "${step}", kind: "choice", ask: "TODO: ${ask}", options: ["TODO: the right option", "TODO: a mistake that a beginner makes", "TODO: another mistake of a beginner"], ok: 0,\n      miss: { 1: ${why}, 2: ${why} }, hint: "TODO: a small push to the idea.", then: ["TODO: what the answer shows."] },\n`;
  const pipe = (focus: string) => `pipe: { show: ["question", "model", "answer"], focus: "${focus}" }`;
  const steps = [
    ...[1, 2, 3].flatMap((n) => [
      show(`idea${n}`, `idea ${n}`, n === 1 ? "a problem or a question that the reader knows from work." : "the problem that the last idea leaves open.", "the idea that answers it, with its real term."),
      choice(`ask${n}`, `a decision in a new situation, about idea ${n}.`),
    ]),
    show("whole", "the whole picture", "one question of a customer enters the diagram.", "what the next box does with it.", [pipe("question"), pipe("model")]),
    `    { id: "rest", kind: "rest", title: "You have the idea", say: "TODO: what the reader can do now.\\nTODO: what comes next." },\n`,
    show("why", "why it works this way", "the older or simpler way, and where exactly it fails.", "the tools that people use for this, and what each one does."),
    show("hand", "inside, by hand", "two to four small numbers, and what to do with them.", "the formula, with the same numbers, after the reader has calculated."),
    `    { id: "handask", kind: "number", ask: "TODO: the calculation, with new numbers: what is 3 × 4?", value: 12, tolerance: 0, hint: "TODO: the first step of the calculation.", then: ["TODO: the calculation in full."] },\n`,
    show("breaks", "where it breaks", "a case that looks as if it works.", "the change that surprises. Do not say the result yet."),
    `    { id: "guess", kind: "choice", guess: true, ask: "TODO: what do you think happens?", options: ["TODO: the measured result", "TODO: what most readers expect", "TODO: another guess"], ok: 0, miss: {},\n      hint: "TODO: what to think about.", then: ["TODO: the result, the reason, and what to do."] },\n`,
    `    { id: "build", kind: "build", title: "TODO: build the core of the idea", keep: "TODO: what the reader wrote.",
      task: ["TODO: the whole task, for a reader who writes it without help."],
      parts: [{
        title: "TODO: the first part", say: "TODO: what these lines do, and the question that the gap answers.",
        code: "def total(points, times):\\n    return ___\\n", fill: ["points * times"],
        tests: [{ call: "total(3, 4)", want: "12", why: "TODO: the example that the reader calculated by hand." }],
        hint: "TODO: point back to the calculation.",
      }],
      play: "print(total(3, 4))",
      starter: "def total(points, times):\\n    return 0\\n",
      tests: [{ call: "total(3, 4)", want: "12", why: "TODO: what this test checks." }],
      hints: ["TODO: a small push.", "TODO: nearly the answer."],
      solution: "def total(points, times):\\n    return points * times\\n",
      then: ["TODO: what the result shows about where it breaks."] },\n`,
  ];
  const options = (ok: number) => [0, 1, 2].map((n) => `      o("TODO: ${n === ok ? "the right option" : `wrong option ${n + 1}`}", ${why}),\n`).join("");
  return {
    [`src/content/lessons/${id}.ts`]: `import type { Lesson } from "../types";
import { scene } from "./scene";

export const lesson: Lesson = {
  id: "${id}", chapter: "${chapter}", title: ${text(title)}, line: "TODO: what the reader learns, in plain words.", minutes: 6, question: "${id}",
  see: "TODO: what the reader will understand, in one line.",
  builds: "TODO: what the reader will build, in one line.",
  steps: [
${steps.join("")}  ],
  links: [
    { title: "TODO: the title of one link to go further", from: "TODO: who made it", url: "https://example.com/", type: "Article", level: "Easy", length: "TODO: how long", why: "TODO: what it adds.", part: "TODO: the part to read.", ask: "TODO: a question that it answers." },
  ],
  sources: [
    { title: "TODO: the title of a source that you opened", from: "TODO: who wrote it", url: "https://example.com/", year: 2026, backs: "TODO: the claim that it backs." },
  ],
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
    [`src/components/figures/${id}.tsx`]: `// TODO: draw the idea of the lesson, small for lists and large for its first screen.
// Then export its moves, so that it shows the idea under the pointer. Look at chunk.tsx for an example.
export const small = <rect x="8" y="8" width="32" height="32" strokeDasharray="3 4" />;
export const large = <rect x="12" y="8" width="306" height="168" strokeDasharray="3 4" />;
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
    [`src/lesson/each/${id}.test.tsx`]: `// @vitest-environment jsdom
import { lesson } from "@/content/lessons/${id}";
import { testLesson } from "./test-lesson";

testLesson(lesson);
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
  1. Read docs/TEACHING.md. Write the text in place of each TODO. A build has 3 to 5 parts.
  2. Set the place of "${id}" in src/content/order.ts, as docs/SYLLABUS.md has it.
  3. Draw the pictures in src/lesson/scenes/${id}.tsx, and the lesson in src/components/figures/${id}.tsx.
  4. Add new words to src/content/words.ts, and new sources to docs/SOURCES.md.
  5. When the chapter has all its lessons, take it out of src/content/planned.ts and set ready: true in src/content/lessons/index.ts.
     Until then, the lesson opens only at /lesson/${id}, and no list shows it.
Run "npm test -- each/${id}.test lesson-files" while you write. It tests this lesson only, and names what is missing. Run "npm test" at the end.`;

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
