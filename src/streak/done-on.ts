import { DRILL_LINES as DRILLS } from "@/content/lines";
import { LESSON_LIST as LESSONS } from "@/content/outline";
import { answersOf, READY_IDS } from "@/progress/logic";
import type { Progress } from "@/lib/store";

export interface Entry { kind: "lesson" | "back" | "round" | "drill" | "other"; title: string; note: string }

/** What the reader did on one day, in the order: lessons, questions that came back, follow-up rounds, drills. Content that left the site is not listed. */
export function doneOn(p: Progress, day: string): Entry[] {
  const out: Entry[] = [];
  const marks = (kind: "lesson" | "cold", question: string) => answersOf(p, question).filter((m) => m.kind === kind && m.day === day);
  for (const l of LESSONS) {
    const mark = marks("lesson", l.question).at(-1), first = p.lessons[l.id]?.done === day;
    // Marks without cases are older. The reader set them, so they are no result.
    if (first || mark) out.push({ kind: "lesson", title: l.title, note: `${first ? "Lesson finished" : "Lesson done again"}${mark?.cases ? `, ${mark.got} of ${mark.of} cases right` : ""}` });
  }
  for (const q of READY_IDS) for (const m of marks("cold", q)) {
    out.push({ kind: "back", title: LESSONS.find((l) => l.question === q)!.title, note: `The question came back${m.cases ? `, ${m.got} of ${m.of} cases right` : ""}` });
  }
  for (const l of LESSONS) {
    const round = p.rounds[l.id]?.days.find((d) => d.day === day);
    if (round) out.push({ kind: "round", title: l.title, note: `Follow-up round, ${round.got} of 3 strong replies` });
  }
  for (const d of DRILLS) if (p.drills[d.id] === day || p.drillDays[d.id]?.includes(day)) out.push({ kind: "drill", title: d.title, note: "Drill done" });
  if (!out.length && p.activeDays.includes(day)) out.push({ kind: "other", title: "Practice", note: "You practised a question or worked on a project." });
  return out;
}
