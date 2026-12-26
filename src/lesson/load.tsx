import { type ComponentType, use } from "react";
import { loadChecks } from "@/content/load-checks";
import { LESSON_IDS } from "@/content/order";
import type { Lesson, Panel, SceneId } from "@/content/types";
import { whenIdle } from "@/lib/idle";
import { keep } from "@/lib/load";
import { STATIC } from "@/lib/static";
import type { ChooseProps } from "./choose";

/** The files that draw pictures. A lesson loads only the ones that its panels use. */
const FILES = {
  model: () => import("./scenes/model"),
  "model-deep": () => import("./scenes/model-deep"),
  rag: () => import("./scenes/rag"),
  "rag-deep": () => import("./scenes/rag-deep"),
  docs: () => import("./scenes/docs"),
  "docs-deep": () => import("./scenes/docs-deep"),
  embed: () => import("./scenes/embed"),
  "embed-deep": () => import("./scenes/embed-deep"),
  chunk: () => import("./scenes/chunk"),
  "chunk-deep": () => import("./scenes/chunk-deep"),
  hybrid: () => import("./scenes/hybrid"),
  "hybrid-deep": () => import("./scenes/hybrid-deep"),
  measure: () => import("./scenes/measure"),
  "measure-deep": () => import("./scenes/measure-deep"),
  grounded: () => import("./scenes/grounded"),
  "grounded-deep": () => import("./scenes/grounded-deep"),
  chat: () => import("./scenes/chat"),
  "chat-deep": () => import("./scenes/chat-deep"),
  scale: () => import("./scenes/scale"),
  "scale-deep": () => import("./scenes/scale-deep"),
  space: () => import("./space/space"),
  try: () => import("./panels/try"),
};
export type File = keyof typeof FILES;

export const SCENE_FILES: Record<SceneId, File> = {
  grow: "model", pile: "model", facts: "model", memory: "model",
  cut: "model-deep", exam: "model-deep", rare: "model-deep", scores: "model-deep", sharpen: "model-deep", softmax: "model-deep", strip: "model-deep", sure: "model-deep",
  folder: "docs", signs: "docs", tablerow: "docs", scanned: "docs", look: "docs",
  changes: "docs-deep", found: "docs-deep", repeats: "docs-deep", rownames: "docs-deep", silent: "docs-deep", spoil: "docs-deep",
  days: "rag", stack: "rag", find: "rag",
  bare: "rag-deep", count: "rag-deep", marks: "rag-deep", parcel: "rag-deep", places: "rag-deep", room: "rag-deep",
  words: "embed", numbers: "embed", pairs: "embed", space: "embed", models: "embed",
  together: "embed-deep", once: "embed-deep", arrows: "embed-deep", learn: "embed-deep", opposite: "embed-deep",
  topics: "chunk", shatter: "chunk", large: "chunk", stamp: "chunk",
  average: "chunk-deep", blur: "chunk-deep", dilute: "chunk-deep", repeat: "chunk-deep", unread: "chunk-deep",
  lists: "hybrid", code: "hybrid", join: "hybrid", price: "hybrid",
  byhand: "hybrid-deep", counted: "hybrid-deep", typed: "hybrid-deep", weigh: "hybrid-deep",
  examples: "measure", run: "measure", mix: "measure", answers: "measure",
  bounds: "measure-deep", certain: "measure-deep", doubt: "measure-deep", draw: "measure-deep", flips: "measure-deep", sums: "measure-deep",
  broken: "grounded", crowd: "grounded", refuse: "grounded", proof: "grounded",
  graded: "grounded-deep", lay: "grounded-deep", named: "grounded-deep", sheets: "grounded-deep", tally: "grounded-deep", cost: "grounded-deep",
  twins: "chat", history: "chat", standalone: "chat",
  prompts: "chat-deep", swap: "chat-deep", calls: "chat-deep",
  skip: "scale", effort: "scale", rights: "scale", fresh: "scale",
  bytes: "scale-deep", repair: "scale-deep", road: "scale-deep", walk: "scale-deep",
};
/** The id of a scene, with a capital, is the name of its component in the file. */
export const sceneName = (id: SceneId) => id[0]!.toUpperCase() + id.slice(1);

export const filesFor = (panels: Panel[]) => [...new Set(panels.flatMap((p): File[] => (p.p === "scene" ? [SCENE_FILES[p.id]] : p.p === "try" ? ["try"] : p.p === "map" ? ["space"] : [])))];
export const loadFile = keep((file) => FILES[file as File]() as Promise<object>);

// Each name here is one chunk, so a page loads one lesson only.
const TEXTS = import.meta.glob<Lesson>(["../content/lessons/*.ts", "!**/index.ts", "!**/scene.ts", "!**/*-own.ts"], { import: "lesson" });
/** Pictures that a lesson uses before the reader is far into it, next to its own file. */
const ALSO: Record<string, File[]> = { embed: ["space", "try"] };
const fileNamed = (name: string): File[] => (Object.hasOwn(FILES, name) ? [name as File] : []);
const filesOf = (id: string): File[] => (LESSON_IDS.includes(id) ? [...fileNamed(id), ...(ALSO[id] ?? [])] : []);
/** Pictures far down a long lesson. The page does not wait for them, or it would be too large. */
export const laterFiles = (id: string) => (LESSON_IDS.includes(id) ? fileNamed(`${id}-deep`) : []);

/** The text of one lesson, or nothing for an unknown id. */
export const loadLesson = keep(async (id) => (LESSON_IDS.includes(id) ? TEXTS[`../content/lessons/${id}.ts`]?.() : undefined));
export const loadCases = keep(async (id) => (await loadChecks(id)).slice(0, 3));
/** The text, the cases and the pictures, so that nothing is missing when the reader reaches it. The later pictures load once the page is quiet. */
export const loadLessonPage = keep(async (id) => {
  const [lesson] = await Promise.all([loadLesson(id), loadCases(id), ...filesOf(id).map(loadFile)]);
  if (!STATIC) laterFiles(id).forEach((file) => whenIdle(() => loadFile(file), true));
  return lesson;
});

export function Scene({ id, at }: { id: SceneId; at: number }) {
  const Draw = (use(loadFile(SCENE_FILES[id])) as Record<string, ComponentType<{ at: number }>>)[sceneName(id)]!;
  return <Draw at={at} />;
}
/** The list to choose from. Only a few screens need it, so it comes with them. */
const choose = keep(() => import("./choose"));
export const loadChoose = () => choose("");
export function Choose(props: ChooseProps) {
  const { default: Draw } = use(loadChoose());
  return <Draw {...props} />;
}

export function PickMap(props: { q?: number; target: number; onPick?: (page: string) => void }) {
  const { Pick } = use(loadFile("space")) as { Pick: ComponentType<typeof props> };
  return <Pick {...props} />;
}
export function Try(props: { p: "try"; q: number }) {
  const { default: Draw } = use(loadFile("try")) as { default: ComponentType<typeof props> };
  return <Draw {...props} />;
}
