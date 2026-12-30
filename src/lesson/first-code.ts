import type { Lesson } from "@/content/types";
import type { Gaps } from "@/lib/store";
import { fitting, wholeCode } from "./gaps";

// Not through load.tsx: the lesson pages share its code, and one more user would split it into more files.
const TEXTS = import.meta.glob<Lesson>(["../content/lessons/*.ts", "!**/index.ts", "!**/scene.ts", "!**/*-own.ts"], { import: "lesson" });

/** The code that the last part of a build begins from with these answers. Nothing for a build that is gone. */
export async function firstCode(lesson: string, step: string, gaps?: Gaps) {
  const found = (await TEXTS[`../content/lessons/${lesson}.ts`]?.())?.steps.find((s) => s.id === step);
  return found?.kind === "build" && found.parts ? wholeCode(found, found.parts, fitting(found.parts, gaps)) : undefined;
}
