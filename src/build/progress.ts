import type { Project } from "@/content/types";
import { useSelect } from "@/lib/store";

const NONE: number[] = [];

/** Which must-haves are ticked. Imported data can hold numbers that no longer exist, so only real items count. */
export function useChecklist(project: Project) {
  const saved = useSelect((p) => p.projects[project.id]) ?? NONE;
  const ticked = project.must.map((_, i) => saved.includes(i));
  const done = ticked.filter(Boolean).length;
  return { ticked, done, of: project.must.length, all: done === project.must.length };
}
