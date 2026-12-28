import { DRILLS, KINDS } from "@/content/drills";
import { CHAPTERS, isListed, LESSONS } from "@/content/lessons";
import { LESSON_LIST } from "@/content/outline";
import { PLANNED } from "@/content/planned";
import { PROJECTS } from "@/content/projects";
import { QUESTIONS } from "@/content/questions";
import { WORDS } from "@/content/words";
import { ROUND_MINUTES } from "@/follow/logic";
import { ROUNDS } from "@/follow/rounds";
import { plain } from "@/lib/markup";
import { FIRST_LESSON } from "./first-lesson.data";
import type { Entry } from "./match";

export const ROUND_GROUP = "Follow-up rounds";
export const PAGES: Entry[] = [
  { id: "home", title: "Home", detail: "What this site is, and the whole course in one picture", to: "/", more: "start front first about" },
  { id: "course", title: "Course", detail: "Your next step, and all chapters and lessons", to: "/course", more: "today plan week streak syllabus" },
  { id: "practice", title: "Practice", detail: "Short drills, and projects to build", to: "/practice", more: "practise exercises drills build projects take-home portfolio" },
  { id: "interview", title: "Interview", detail: "Interview questions, follow-up rounds, and drills for talking and design", to: "/interview", more: "job questions answer explain defend design mock practise" },
  { id: "words", title: "Words", detail: "Every term on this site, in plain words", to: "/words", more: "glossary dictionary terms meaning" },
  { id: "progress", title: "Progress", detail: "What you have finished, and what you remember", to: "/progress", more: "score answers export import" },
].map((p) => ({ ...p, id: `page-${p.id}`, group: "Pages" }));

const listed = LESSONS.filter(isListed);
/** Everything that the search finds. The build writes the list, so the search does not load every lesson. */
export const ENTRIES: Entry[] = [
  ...listed.map((l) => ({ id: `lesson-${l.id}`, group: "Lessons", title: l.title, detail: `${l.line}, ${l.minutes} min`, to: `/lesson/${l.id}`, more: [...WORDS.filter((w) => FIRST_LESSON[w.id] === l.id).map((w) => `${w.name} ${w.id}`), ...l.steps.flatMap((s) => (s.kind === "show" ? [plain(s.keep)] : []))].join(" ") })),
  ...WORDS.map((w) => ({ id: `word-${w.id}`, group: "Words", title: w.name, detail: w.text, to: `/words/${w.id}`, also: w.id })),
  ...QUESTIONS.filter((q) => listed.some((l) => l.question === q.id)).map((q) => {
    const lesson = LESSONS.find((l) => l.question === q.id)!;
    return { id: `question-${q.id}`, group: "Interview questions", title: q.text, detail: `Explained in the lesson “${lesson.title}”`, to: `/interview/${q.id}`, more: `${q.topic} ${q.parts.map((p) => p.text).join(" ")}` };
  }),
  ...CHAPTERS.flatMap((c) => (PLANNED[c.id]?.lessons ?? []).map((l) => ({ id: `question-${l.id}`, group: "Interview questions", title: l.question, detail: `Planned for the chapter “${c.title}”`, to: `/chapter/${c.id}`, more: `${l.title} ${l.line}` }))),
  ...LESSON_LIST.filter((l) => ROUNDS[l.id]).map((l) => ({ id: `round-${l.id}`, group: ROUND_GROUP, title: `Follow-up: ${l.title}`, detail: `Three harder questions, ${ROUND_MINUTES} min`, to: `/follow/${l.id}`, also: "followup round", round: { id: l.id, question: l.question } })),
  ...DRILLS.filter((d) => listed.some((l) => l.id === d.lesson)).map((d) => ({ id: `drill-${d.id}`, group: "Drills", title: d.title, detail: `${KINDS[d.kind].name}, ${d.minutes} min`, to: `/drills/${d.id}`, more: d.intro.map(plain).join(" ") })),
  ...PROJECTS.filter(isListed).map((p) => ({ id: `project-${p.id}`, group: "Projects", title: p.title, detail: `${p.size}, ${p.time.toLowerCase()}`, to: `/build/${p.id}`, also: "take-home takehome project", more: plain(p.line) })),
  ...PAGES,
];
