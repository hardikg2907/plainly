import { DRILL_LIST as DRILLS, type DrillBase as Drill, HIDDEN_DRILLS } from "@/content/outline";
import type { Progress } from "@/lib/store";

type State = Pick<Progress, "drills" | "lessons">;

export type Section = "practice" | "interview";
/** Talking, choosing and design train how to explain. All other kinds are hands-on. */
export const sectionOf = (d: Pick<Drill, "kind">): Section => (d.kind === "talk" || d.kind === "choose" || d.kind === "design" ? "interview" : "practice");
export const SECTIONS = { practice: { to: "/practice", name: "Practice" }, interview: { to: "/interview", name: "Interview" } };
export const drillsOf = <D extends Drill>(section: Section, drills = DRILLS as D[]) => drills.filter((d) => sectionOf(d) === section);
/** A drill of a chapter that is not ready opens by its address, so it needs its section too. */
export const sectionOfId = (id: string) => sectionOf([...DRILLS, ...HIDDEN_DRILLS].find((d) => d.id === id) ?? { kind: "bug" });

/** The drill to do now: a new one from a finished lesson, or else the one that was done longest ago. */
export function suggest(p: State, section: Section = "practice", not?: string): Drill | null {
  const known = drillsOf(section).filter((d) => d.id !== not && p.lessons[d.lesson]?.done);
  return known.find((d) => !p.drills[d.id]) ?? known.toSorted((a, b) => p.drills[a.id]!.localeCompare(p.drills[b.id]!))[0] ?? null;
}
/** After a drill there is always a next one in the same section, even when its lesson is not done. */
export function nextDrill(p: State, id: string): Drill {
  const section = sectionOfId(id), fresh = suggest(p, section, id), all = drillsOf(section);
  if (fresh && !p.drills[fresh.id]) return fresh;
  const at = all.findIndex((d) => d.id === id), later = [...all.slice(at + 1), ...all.slice(0, at)];
  return later.find((d) => !p.drills[d.id]) ?? fresh ?? all.find((d) => d.id !== id)!;
}

/** Reads "1,650", "1 650", "3.1", "3,1", "27%", "3.1 GB", "€0.40" and "1 cent". */
export function readAmount(text: string, unit = "") {
  let s = text.trim().toLowerCase();
  for (const end of [unit.toLowerCase(), unit.toLowerCase().replace(/s$/, ""), "%"]) if (end && s.endsWith(end)) s = s.slice(0, -end.length);
  s = s.replace(/^[€$£]/, "").replace(/\s/g, "");
  s = /^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s) ? s.replaceAll(",", "") : s.replace(",", ".");
  return /^(\d+\.?\d*|\.\d+)$/.test(s) ? Number(s) : null;
}
export const close = (n: number, part: { value: number; tolerance: number }) => Math.abs(n - part.value) <= part.tolerance + 1e-9;

export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
