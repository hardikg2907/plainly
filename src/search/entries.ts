import { DRILLS, KINDS } from "@/content/drills";
import { LESSONS } from "@/content/lessons";
import { PROJECTS } from "@/content/projects";
import { QUESTIONS } from "@/content/questions";
import { WORDS } from "@/content/words";
import { plain } from "@/lib/markup";
import { FIRST_LESSON } from "./first-lesson";
import { type Entry, toDocs } from "./match";

const PAGES: Entry[] = [
  { id: "today", title: "Today", detail: "Your next step and this week’s plan", to: "/", more: "home plan week streak" },
  { id: "drills", title: "Drills", detail: "Short exercises for one skill at a time", to: "/drills", more: "practice practise exercises" },
  { id: "build", title: "Build", detail: "Three take-home projects, from small to large", to: "/build", more: "projects portfolio" },
  { id: "words", title: "Words", detail: "Every term on this site, in plain words", to: "/words", more: "glossary dictionary terms meaning" },
  { id: "readiness", title: "Readiness", detail: "How ready you are for an interview", to: "/readiness", more: "score progress" },
  { id: "start", title: "Before you start", detail: "Ten interview questions, answered without help", to: "/start", more: "day 0 first check" },
].map((p) => ({ ...p, id: `page-${p.id}`, group: "Pages" }));

export const ENTRIES: Entry[] = [
  ...LESSONS.map((l) => ({ id: `lesson-${l.id}`, group: "Lessons", title: l.title, detail: `Lesson, ${l.minutes} min`, to: `/lesson/${l.id}`, more: [...WORDS.filter((w) => FIRST_LESSON.get(w.id) === l).map((w) => `${w.name} ${w.id}`), ...l.steps.flatMap((s) => (s.kind === "show" ? [plain(s.keep)] : []))].join(" ") })),
  ...WORDS.map((w) => ({ id: `word-${w.id}`, group: "Words", title: w.name, detail: w.text, to: `/words/${w.id}`, also: w.id })),
  ...QUESTIONS.map((q) => {
    const lesson = LESSONS.find((l) => l.question === q.id);
    return { id: `question-${q.id}`, group: "Interview questions", title: q.text, detail: lesson ? `Answered in the lesson “${lesson.title}”` : `${q.topic}. The lesson is not written yet, but you can try it in the first check.`, to: lesson ? `/lesson/${lesson.id}` : "/start", more: `${q.topic} ${q.parts.map((p) => p.text).join(" ")}` };
  }),
  ...DRILLS.map((d) => ({ id: `drill-${d.id}`, group: "Drills", title: d.title, detail: `${KINDS[d.kind].name}, ${d.minutes} min`, to: `/drills/${d.id}`, more: d.intro.map(plain).join(" ") })),
  ...PROJECTS.map((p) => ({ id: `project-${p.id}`, group: "Take-homes", title: p.title, detail: `${p.size}, ${p.time.toLowerCase()}`, to: `/build/${p.id}`, also: "take-home takehome project", more: plain(p.line) })),
  ...PAGES,
];
export const DOCS = toDocs(ENTRIES);

/** What an empty box offers: the next lesson, one thing to practise, one thing to build, then the pages. */
export function startingPoints(doneLessons: string[]) {
  const next = LESSONS.find((l) => !doneLessons.includes(l.id)) ?? LESSONS[0]!;
  const talk = DRILLS.find((d) => d.kind === "talk") ?? DRILLS[0]!;
  const ids = [`lesson-${next.id}`, `drill-${talk.id}`, `project-${PROJECTS[0]!.id}`];
  return [
    { name: "Good places to start", entries: ids.map((id) => ENTRIES.find((e) => e.id === id)!) },
    { name: "Pages", entries: PAGES },
  ];
}
