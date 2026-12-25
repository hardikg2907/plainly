import { DRILL_LIST as DRILLS, type DrillLine as Drill, LESSON_LIST as LESSONS } from "@/content/outline";
import type { Progress } from "@/lib/store";

type State = Pick<Progress, "drills" | "lessons">;

export type Section = "practice" | "interview";
/** Talking, choosing and design train how to explain. All other kinds are hands-on. */
export const sectionOf = (d: Pick<Drill, "kind">): Section => (d.kind === "talk" || d.kind === "choose" || d.kind === "design" ? "interview" : "practice");
export const SECTIONS = { practice: { to: "/practice", name: "Practice" }, interview: { to: "/interview", name: "Interview" } };
export const drillsOf = (section: Section, drills = DRILLS) => drills.filter((d) => sectionOf(d) === section);
export const sectionOfId = (id: string) => sectionOf(DRILLS.find((d) => d.id === id) ?? { kind: "bug" });

/** Writing by hand is optional, so it is never suggested before the rest. */
const order = [...DRILLS.filter((d) => d.kind !== "code"), ...DRILLS.filter((d) => d.kind === "code")];

/** The drill to do now: a new one from a finished lesson, or else the one that was done longest ago. */
export function suggest(p: State, section: Section = "practice", not?: string): Drill | null {
  const known = drillsOf(section, order).filter((d) => d.id !== not && p.lessons[d.lesson]?.done);
  return known.find((d) => !p.drills[d.id]) ?? known.toSorted((a, b) => p.drills[a.id]!.localeCompare(p.drills[b.id]!))[0] ?? null;
}
/** After a drill there is always a next one in the same section, even when its lesson is not done. */
export function nextDrill(p: State, id: string): Drill {
  const section = sectionOfId(id), fresh = suggest(p, section, id), all = drillsOf(section, order);
  if (fresh && !p.drills[fresh.id]) return fresh;
  return all.find((d) => d.id !== id && !p.drills[d.id]) ?? fresh ?? all.find((d) => d.id !== id)!;
}
export const nextLesson = (p: State) => LESSONS.find((l) => !p.lessons[l.id]?.done);

/** Reads "1,650", "1 650", "3.1", "3,1", "27%" and "3.1 GB". */
export function readAmount(text: string, unit = "") {
  let s = text.trim().toLowerCase();
  for (const end of [unit.toLowerCase(), "%"]) if (end && s.endsWith(end)) s = s.slice(0, -end.length);
  s = s.replace(/\s/g, "");
  s = /^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s) ? s.replaceAll(",", "") : s.replace(",", ".");
  return /^(\d+\.?\d*|\.\d+)$/.test(s) ? Number(s) : null;
}
export const close = (n: number, part: { value: number; tolerance: number }) => Math.abs(n - part.value) <= part.tolerance + 1e-9;

export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
