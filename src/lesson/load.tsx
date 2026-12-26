import { type ComponentType, use } from "react";
import { loadFigure } from "@/components/own-figure";
import { loadPopover } from "@/components/lazy-popover";
import { loadWords } from "@/components/rich-text";
import { loadChecks } from "@/content/load-checks";
import { loadQuestion } from "@/content/load-question";
import { LESSON_IDS } from "@/content/order";
import type { Lesson, Panel, SceneId } from "@/content/types";
import { whenIdle } from "@/lib/idle";
import { keep } from "@/lib/load";
import { STATIC } from "@/lib/static";
import type { ChooseProps } from "./choose";

type Module = () => Promise<object>;
/** The files that draw pictures, by their names. A lesson loads only the ones that its panels use. */
const DRAWINGS = import.meta.glob<object>(["./scenes/*.tsx", "!**/*.test.tsx", "!**/shapes.tsx", "!**/sketch.tsx"]);
const FILES: Record<string, Module> = {
  ...Object.fromEntries(Object.entries(DRAWINGS).map(([path, load]) => [path.slice("./scenes/".length, -".tsx".length), load])),
  space: () => import("./space/space"),
  try: () => import("./panels/try"),
};
/** The name of a picture file, such as "rag-deep". */
export type File = string;

const NAMES = import.meta.glob<Partial<Record<File, readonly SceneId[]>>>("./scenes/*.names.ts", { eager: true, import: "default" });
export const SCENE_FILES = Object.fromEntries(Object.values(NAMES).flatMap((files) => Object.entries(files).flatMap(([file, ids]) => ids!.map((id) => [id, file])))) as Record<SceneId, File>;
/** The id of a scene, with a capital, is the name of its component in the file. */
export const sceneName = (id: SceneId) => id[0]!.toUpperCase() + id.slice(1);

export const filesFor = (panels: Panel[]) => [...new Set(panels.flatMap((p): File[] => (p.p === "scene" ? [SCENE_FILES[p.id]] : p.p === "try" ? ["try"] : p.p === "map" ? ["space"] : [])))];
export const loadFile = keep((file) => FILES[file]!());

// Each name here is one chunk, so a page loads one lesson only.
const TEXTS = import.meta.glob<Lesson>(["../content/lessons/*.ts", "!**/index.ts", "!**/scene.ts", "!**/*-own.ts"], { import: "lesson" });
/** Pictures that a lesson uses before the reader is far into it, next to its own file. */
const ALSO: Record<string, File[]> = { embed: ["space", "try"] };
const fileNamed = (name: string): File[] => (Object.hasOwn(FILES, name) ? [name] : []);
const filesOf = (id: string): File[] => (LESSON_IDS.includes(id) ? [...fileNamed(id), ...(ALSO[id] ?? [])] : []);
/** Pictures far down a long lesson. The page does not wait for them, or it would be too large. */
export const laterFiles = (id: string) => (LESSON_IDS.includes(id) ? fileNamed(`${id}-deep`) : []);

/** The text of one lesson, or nothing for an unknown id. */
export const loadLesson = keep(async (id) => (LESSON_IDS.includes(id) ? TEXTS[`../content/lessons/${id}.ts`]?.() : undefined));
export const loadCases = keep(async (id) => (await loadChecks(id)).slice(0, 3));
/** The text, the cases and the pictures, so that nothing is missing when the reader reaches it. The later pictures load once the page is quiet. */
export const loadLessonPage = keep(async (id) => {
  const [lesson] = await Promise.all([loadLesson(id), loadCases(id), loadFigure(id), loadQuestion(id), ...filesOf(id).map(loadFile)]);
  if (!STATIC) {
    laterFiles(id).forEach((file) => whenIdle(() => loadFile(file), true));
    // So that a word still opens when the connection is lost later.
    whenIdle(() => Promise.all([loadWords(), loadPopover()]));
  }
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
