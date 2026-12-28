import { CHAPTERS, LESSONS } from "@/content/lessons";
import { PLANNED } from "@/content/planned";

/** What the picture of the course shows. A new chapter or lesson changes the picture by itself. */
let below = 0;
export const STAIRS = CHAPTERS.map(({ id, title, ready }) => {
  const lessons = (ready ? LESSONS.filter((l) => l.chapter === id) : PLANNED[id]!.lessons).map((l) => ({ id: l.id, title: l.title }));
  const at = below;
  below += lessons.length;
  return { id, title, ready, lessons, below: at };
});
export const FIRST = { id: LESSONS[0]!.id, title: LESSONS[0]!.title };
