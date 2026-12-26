import saved from "../../../public/data/scale_walk.json";
import walked from "@/data/scale-walk.json";
import model from "@/data/model.json";
import { data } from "@/lib/search";

// Only plain values: the build keeps them and leaves the large files that they come from.
const { scores, near } = saved;
const LINKS_EACH = 4;
const own = near.map((list) => list.slice(0, LINKS_EACH));
// A link goes both ways.
const links = own.map((mine, i) => new Set([...mine, ...own.flatMap((theirs, j) => (theirs.includes(i) ? [j] : []))]));
const isList = data.sets.section.chunks.map((c) => c.page.startsWith("errors-"));
const closest = (q: number) => scores[q]!.indexOf(Math.max(...scores[q]!));
/** The greedy walk, as the reader builds it. */
function walk(q: number, start: number) {
  const path = [start];
  for (;;) {
    const here = path.at(-1)!;
    const better = [...links[here]!].reduce((a, b) => (scores[q]![b]! > scores[q]![a]! ? b : a), here);
    if (better === here) return { path, best: closest(q) };
    path.push(better);
  }
}
const asked = (question: string) => data.questions.findIndex((x) => x.question === question);

export const POINTS = walked.map as [number, number][];
export const LISTS = isList;
export const LINKS = links.flatMap((to, i) => [...to].filter((j) => j > i).map((j): [number, number] => [i, j]));
export const WALK = walk(asked("The app keeps logging me out"), 42);
export const TRAP = walk(asked("My parcel never showed up"), 19);
/** Its own links, for the first look at the map. */
export const OWN = own[WALK.path[0]!]!.map((j): [number, number] => [WALK.path[0]!, j]);

const found = (room: number, rule: boolean) => Math.round(100 * walked.room.find((r) => r.room === room && r.rule === rule)!.found);
export const COMPARED = Math.round(walked.room.find((r) => r.room === 10 && r.rule)!.compared);
export const FOUND = { one: found(1, false), listed: found(10, false), ruled: found(10, true) };

export const SIZE = model.vector.size;
export const ONE = SIZE * 4, HALF = SIZE * 2, LINK_BYTES = 16 * 2 * 4;
