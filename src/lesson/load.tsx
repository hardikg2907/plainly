import { type ComponentType, use } from "react";
import type { Check } from "@/content/checks";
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

const LESSONS: Record<string, { text: () => Promise<Lesson>; cases: () => Promise<{ CASES: Check[] }>; files: File[]; later?: File[] }> = {
  model: { text: () => import("@/content/lessons/model").then((m) => m.model), cases: () => import("./cases/model.data"), files: ["model"], later: ["model-deep"] },
  rag: { text: () => import("@/content/lessons/rag").then((m) => m.rag), cases: () => import("./cases/rag.data"), files: ["rag"], later: ["rag-deep"] },
  embed: { text: () => import("@/content/lessons/embed").then((m) => m.embed), cases: () => import("./cases/embed.data"), files: ["embed", "space", "try"], later: ["embed-deep"] },
  docs: { text: () => import("@/content/lessons/docs").then((m) => m.docs), cases: () => import("./cases/docs.data"), files: ["docs"], later: ["docs-deep"] },
  chunk: { text: () => import("@/content/lessons/chunk").then((m) => m.chunk), cases: () => import("./cases/chunk.data"), files: ["chunk"], later: ["chunk-deep"] },
  hybrid: { text: () => import("@/content/lessons/hybrid").then((m) => m.hybrid), cases: () => import("./cases/hybrid.data"), files: ["hybrid"], later: ["hybrid-deep"] },
  measure: { text: () => import("@/content/lessons/measure").then((m) => m.measure), cases: () => import("./cases/measure.data"), files: ["measure"], later: ["measure-deep"] },
  grounded: { text: () => import("@/content/lessons/grounded").then((m) => m.grounded), cases: () => import("./cases/grounded.data"), files: ["grounded"], later: ["grounded-deep"] },
  chat: { text: () => import("@/content/lessons/chat").then((m) => m.chat), cases: () => import("./cases/chat.data"), files: ["chat"], later: ["chat-deep"] },
  scale: { text: () => import("@/content/lessons/scale").then((m) => m.scale), cases: () => import("./cases/scale.data"), files: ["scale"], later: ["scale-deep"] },
};
const lessonAt = (id: string) => (Object.hasOwn(LESSONS, id) ? LESSONS[id] : undefined);
/** Pictures far down a long lesson. The page does not wait for them, or it would be too large. */
export const laterFiles = (id: string) => lessonAt(id)?.later ?? [];

/** The text of one lesson, or nothing for an unknown id. */
export const loadLesson = keep(async (id) => lessonAt(id)?.text());
export const loadCases = keep(async (id) => (await lessonAt(id)?.cases())?.CASES ?? []);
/** The text, the cases and the pictures, so that nothing is missing when the reader reaches it. The later pictures load once the page is quiet. */
export const loadLessonPage = keep(async (id) => {
  const [lesson] = await Promise.all([loadLesson(id), loadCases(id), ...(lessonAt(id)?.files ?? []).map(loadFile)]);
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
