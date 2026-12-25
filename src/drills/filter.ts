import { DRILL_LIST as DRILLS, type DrillLine, LESSON_LIST as LESSONS, type LessonLine, PROJECT_LIST as PROJECTS, type ProjectLine } from "@/content/outline";
import { roundState } from "@/follow/logic";
import type { Progress } from "@/lib/store";
import { chapterCount, drillsReady, ticksOf } from "@/progress/logic";

export type Filter = "all" | "ready" | "find" | "numbers" | "explain" | "code" | "projects";
export const FILTERS: { id: Filter; name: string }[] = [
  { id: "all", name: "All" }, { id: "ready", name: "Ready for you" }, { id: "find", name: "Find the fault" }, { id: "numbers", name: "Numbers" },
  { id: "explain", name: "Explain and design" }, { id: "code", name: "Code" }, { id: "projects", name: "Projects" },
];
/** Two or three kinds of drills that feel alike share a filter, because each kind alone has only one or two. */
const KIND: Record<DrillLine["kind"], Filter> = { bug: "find", log: "find", numbers: "numbers", choose: "explain", talk: "explain", design: "explain", code: "code" };

const projectReady = (p: Progress, x: ProjectLine) => { const { done, of } = chapterCount(p, x.chapter); return done === of && ticksOf(p, x) < x.must.length; };
/** Ready first, then the ones that wait for a lesson, and the finished ones last. */
export function showDrills(p: Progress, drills: DrillLine[], filter: Filter) {
  const ready = drillsReady(p, drills);
  const rank = (d: DrillLine) => (ready.includes(d) ? 0 : p.drills[d.id] ? 2 : 1);
  return drills.filter((d) => filter === "all" || (filter === "ready" ? ready.includes(d) : KIND[d.kind] === filter)).toSorted((a, b) => rank(a) - rank(b));
}
export const showProjects = (p: Progress, projects: ProjectLine[], filter: Filter) => projects.filter((x) => filter === "all" || filter === "projects" || (filter === "ready" && projectReady(p, x)));
const PLACE = { half: 0, new: 0, due: 1, done: 2, locked: 3 };
/** The lessons whose follow-up round has a row. A round before its lesson has none, so the counts leave it out too. */
export function showRounds(p: Progress, lessons: LessonLine[], filter: Filter) {
  const rank = (l: LessonLine) => PLACE[roundState(p, l)];
  return lessons.filter((l) => (filter === "ready" ? rank(l) === 0 : (filter === "all" || filter === "explain") && rank(l) < 3)).toSorted((a, b) => rank(a) - rank(b));
}
export const countOf = (p: Progress, filter: Filter) => showDrills(p, DRILLS, filter).length + showRounds(p, LESSONS, filter).length + showProjects(p, PROJECTS, filter).length;

/** Stays while the site is open, so a reader who comes back from a drill finds the same list. */
let last: Filter = "all";
export const lastFilter = () => last;
export const keepFilter = (f: Filter) => { last = f; };
