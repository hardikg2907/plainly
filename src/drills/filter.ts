import { DRILL_LIST as DRILLS, type DrillBase, PROJECT_LIST as PROJECTS, type ProjectBase } from "@/content/outline";
import type { Progress } from "@/lib/store";
import { chapterCount, drillsReady, ticksOf } from "@/progress/logic";
import { drillsOf } from "./logic";

export type Filter = "all" | "ready" | "find" | "numbers" | "projects";
export const FILTERS: { id: Filter; name: string }[] = [
  { id: "all", name: "All" }, { id: "ready", name: "Ready for you" }, { id: "find", name: "Find the fault" }, { id: "numbers", name: "Numbers" },
  { id: "projects", name: "Projects" },
];
/** Kinds that feel alike share a filter, because each kind alone has only one or two. The other kinds stand on the interview page. */
const KIND: Partial<Record<DrillBase["kind"], Filter>> = { bug: "find", log: "find", numbers: "numbers" };

const projectReady = (p: Progress, x: ProjectBase) => { const { done, of } = chapterCount(p, x.chapter); return done === of && ticksOf(p, x) < x.must.length; };
/** Ready first, then the ones that wait for a lesson, and the finished ones last. */
export function showDrills<D extends DrillBase>(p: Progress, all: D[], filter: Filter) {
  const drills = drillsOf("practice", all), ready = drillsReady(p, drills);
  const rank = (d: D) => (ready.includes(d) ? 0 : p.drills[d.id] ? 2 : 1);
  return drills.filter((d) => filter === "all" || (filter === "ready" ? ready.includes(d) : KIND[d.kind] === filter)).toSorted((a, b) => rank(a) - rank(b));
}
export const showProjects = <X extends ProjectBase>(p: Progress, projects: X[], filter: Filter) => projects.filter((x) => filter === "all" || filter === "projects" || (filter === "ready" && projectReady(p, x)));
export const countOf = (p: Progress, filter: Filter) => showDrills(p, DRILLS, filter).length + showProjects(p, PROJECTS, filter).length;

/** Stays while the site is open, so a reader who comes back from a drill finds the same list. */
let last: Filter = "all";
export const lastFilter = () => last;
export const keepFilter = (f: Filter) => { last = f; };
