import { lineOf, questionOf } from "@/content/lines";
import { LESSON_LIST } from "@/content/outline";
import { roundState } from "@/follow/logic";
import { placeIn } from "@/lesson/place";
import type { Progress } from "@/lib/store";
import { dueIds, nextStep } from "@/progress/logic";
import { ACTION_ENTRIES, works } from "./actions";
import { ENTRIES, PAGES, ROUND_GROUP } from "./entries.data";
import { type Entry, find, grouped, toDocs } from "./match";

export const DOCS = toDocs([...ENTRIES, ...ACTION_ENTRIES]);
/** What a search shows. A round is there only while the reader can open it. All of them stay, because "follow-up" is the way to look for one. */
export const search = (query: string, p: Progress) => grouped(find(DOCS, query).filter(({ entry: e }) => works(e) && (!e.round || !["locked", "due"].includes(roundState(p, e.round)))), 5, ROUND_GROUP);
const entry = (id: string) => ENTRIES.find((e) => e.id === id)!;

/** The same next step as on the course page. A question that is back stands next to it. */
function nextFor(p: Progress): Entry[] {
  const next = nextStep(p), due = dueIds(p);
  const back = due.map((q) => ({ id: `check-${q}`, group: "", title: questionOf(q).text, detail: "This question is back today", to: "/check" }));
  switch (next.kind) {
    case "welcome": return [{ ...entry(`lesson-${LESSON_LIST[0]!.id}`), detail: `Start here, ${LESSON_LIST[0]!.minutes} min` }];
    case "lesson": return [{ ...entry(`lesson-${next.lesson.id}`), detail: next.half ? `Continue, ${placeIn(lineOf(next.lesson.id), p).minutesLeft} min left` : `Start the next lesson, ${next.lesson.minutes} min` }, ...back.slice(0, 1)];
    case "check": return back.slice(0, 2);
    case "drill": return [entry(`drill-${next.drill.id}`)];
    case "project": return [entry(`project-${next.project.id}`)];
    case "wait": return [];
  }
}
/** What an empty box offers: the reader's next step, the pages, and the actions that people look for. */
export const startingPoints = (p: Progress) => [
  { name: "Your next step", entries: nextFor(p) },
  { name: "Pages", entries: PAGES },
  { name: "Actions", entries: ACTION_ENTRIES.filter((a) => ["settings", "keys", "export"].includes(a.act!)) },
].filter((g) => g.entries.length);
