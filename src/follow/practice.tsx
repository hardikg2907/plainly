import { Figure } from "@/components/figures";
import { List, Minutes, Row } from "@/components/list";
import { type LessonLine, questionOf } from "@/content/outline";
import { sayDay } from "@/lib/dates";
import { type Filter, showRounds } from "@/drills/filter";
import type { Progress } from "@/lib/store";
import { cn } from "@/lib/utils";
import { count, lessonsIn } from "@/progress/logic";
import { ROUND_MINUTES, roundState } from "./logic";

function RoundRow({ p, lesson }: { p: Progress; lesson: LessonLine }) {
  const state = roundState(p, lesson), saved = p.rounds[lesson.id], last = saved?.days.at(-1);
  return (
    <Row to={state === "due" ? "/check" : `/follow/${lesson.id}`} art={<Figure lesson={lesson.id} />} title={lesson.title} line={questionOf(lesson.question).short} strong={state !== "done"}
      state={state === "due" ? "back" : state === "done" ? "finished" : state === "half" ? "started" : "next"} value={(saved?.picks.length ?? 0) / 3}
      note={state === "due" ? "Back today, answer it first" : state === "done" ? `${last!.got} of 3, ${sayDay(last!.day)}` : <><span>{state === "half" ? "Continue" : "Ready"}</span><Minutes className="whitespace-nowrap min-[700px]:w-[4.75rem]">{ROUND_MINUTES} min</Minutes></>} />
  );
}

/** The follow-up rounds of a chapter. A round opens with its lesson, so only the open ones take a row. */
export function Rounds({ p, chapter, filter, className }: { p: Progress; chapter: string; filter: Filter; className?: string }) {
  const lessons = lessonsIn(chapter), rows = showRounds(p, lessons, filter), locked = lessons.filter((l) => roundState(p, l) === "locked"), next = locked[0];
  // The filter for what is ready has no place for what is still closed.
  if (!rows.length && (filter !== "all" && filter !== "explain" || !lessons.length)) return null;
  return (
    <section aria-labelledby={`f-${chapter}`} className={cn("flex flex-col gap-3", className)}>
      <div>
        <h3 id={`f-${chapter}`} className="type-section">Follow-up rounds</h3>
        <p className="text-muted-foreground">An interviewer does not stop after your first answer. Each round has three harder questions.</p>
      </div>
      {rows.length ? <List>{rows.map((l) => <RoundRow key={l.id} p={p} lesson={l} />)}</List> : null}
      {next && filter !== "ready" ? <p className="type-label text-muted-foreground">{rows.length ? `${count(locked.length, "more round opens", "more rounds open")} with the lessons, the next one` : "The first round opens"} after “{next.title}”.</p> : null}
    </section>
  );
}
