import { DRILLS, KINDS } from "@/content/drills";
import { CHAPTERS, LESSONS } from "@/content/lessons";
import { PLANNED } from "@/content/planned";
import { PROJECTS } from "@/content/projects";
import { QUESTIONS } from "@/content/questions";
import { WORDS } from "@/content/words";
import { questionOf } from "@/content/outline";
import { placeIn } from "@/lesson/place";
import { ROUND_MINUTES, roundState } from "@/follow/logic";
import { ROUNDS } from "@/follow/rounds";
import { plain } from "@/lib/markup";
import type { Progress } from "@/lib/store";
import { dueIds, nextStep } from "@/progress/logic";
import { ACTION_ENTRIES, works } from "./actions";
import { FIRST_LESSON } from "./first-lesson";
import { type Entry, find, grouped, toDocs } from "./match";

const ROUND_GROUP = "Follow-up rounds";
const PAGES: Entry[] = [
  { id: "course", title: "Course", detail: "Your next step, and all chapters and lessons", to: "/", more: "home today plan week streak syllabus" },
  { id: "practice", title: "Practice", detail: "Short drills, and projects to build", to: "/practice", more: "practise exercises drills build projects take-home portfolio" },
  { id: "words", title: "Words", detail: "Every term on this site, in plain words", to: "/words", more: "glossary dictionary terms meaning" },
  { id: "progress", title: "Progress", detail: "What you have finished, and what you remember", to: "/progress", more: "score answers export import" },
].map((p) => ({ ...p, id: `page-${p.id}`, group: "Pages" }));

export const ENTRIES: Entry[] = [
  ...LESSONS.map((l) => ({ id: `lesson-${l.id}`, group: "Lessons", title: l.title, detail: `Lesson, ${l.minutes} min`, to: `/lesson/${l.id}`, more: [...WORDS.filter((w) => FIRST_LESSON.get(w.id) === l).map((w) => `${w.name} ${w.id}`), ...l.steps.flatMap((s) => (s.kind === "show" ? [plain(s.keep)] : []))].join(" ") })),
  ...WORDS.map((w) => ({ id: `word-${w.id}`, group: "Words", title: w.name, detail: w.text, to: `/words/${w.id}`, also: w.id })),
  ...QUESTIONS.map((q) => {
    const lesson = LESSONS.find((l) => l.question === q.id)!;
    return { id: `question-${q.id}`, group: "Interview questions", title: q.text, detail: `Answered in the lesson “${lesson.title}”`, to: `/lesson/${lesson.id}`, more: `${q.topic} ${q.parts.map((p) => p.text).join(" ")}` };
  }),
  ...CHAPTERS.flatMap((c) => (PLANNED[c.id]?.lessons ?? []).map((l) => ({ id: `question-${l.id}`, group: "Interview questions", title: l.question, detail: `Planned for the chapter “${c.title}”`, to: `/chapter/${c.id}`, more: l.title }))),
  ...LESSONS.filter((l) => ROUNDS[l.id]).map((l) => ({ id: `round-${l.id}`, group: ROUND_GROUP, title: `Follow-up: ${l.title}`, detail: `Three harder questions, ${ROUND_MINUTES} min`, to: `/follow/${l.id}`, also: "followup round", round: l })),
  ...DRILLS.map((d) => ({ id: `drill-${d.id}`, group: "Drills", title: d.title, detail: `${KINDS[d.kind].name}, ${d.minutes} min`, to: `/drills/${d.id}`, more: d.intro.map(plain).join(" ") })),
  ...PROJECTS.map((p) => ({ id: `project-${p.id}`, group: "Projects", title: p.title, detail: `${p.size}, ${p.time.toLowerCase()}`, to: `/build/${p.id}`, also: "take-home takehome project", more: plain(p.line) })),
  ...PAGES,
];
export const DOCS = toDocs([...ENTRIES, ...ACTION_ENTRIES]);
/** What a search shows. A round is there only while the reader can open it. All of them stay, because "follow-up" is the way to look for one. */
export const search = (query: string, p: Progress) => grouped(find(DOCS, query).filter(({ entry: e }) => works(e) && (!e.round || !["locked", "due"].includes(roundState(p, e.round)))), 5, ROUND_GROUP);
const entry = (id: string) => ENTRIES.find((e) => e.id === id)!;

/** The same next step as on the course page. A question that is back stands next to it. */
function nextFor(p: Progress): Entry[] {
  const next = nextStep(p), due = dueIds(p);
  const back = due.map((q) => ({ id: `check-${q}`, group: "", title: questionOf(q).text, detail: "This question is back today", to: "/check" }));
  switch (next.kind) {
    case "welcome": return [{ ...entry(`lesson-${LESSONS[0]!.id}`), detail: `Start here, ${LESSONS[0]!.minutes} min` }];
    case "lesson": return [{ ...entry(`lesson-${next.lesson.id}`), detail: next.half ? `Continue, ${placeIn(next.lesson, p).minutesLeft} min left` : `Start the next lesson, ${next.lesson.minutes} min` }, ...back.slice(0, 1)];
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
