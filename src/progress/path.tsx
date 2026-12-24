import { CheckIcon } from "lucide-react";
import { Link } from "@/components/link";
import { CHAPTER_LIST as CHAPTERS, LESSON_LIST as LESSONS, type LessonLine as Lesson } from "@/content/outline";
import type { Progress } from "@/lib/store";
import { cn } from "@/lib/utils";
import { isHalf } from "./logic";
import "./progress.css";

function Stop({ lesson, n, p, next, last, draw }: { lesson: Lesson; n: number; p: Progress; next: boolean; last: boolean; draw: boolean }) {
  const done = Boolean(p.lessons[lesson.id]?.done), half = isHalf(p, lesson);
  const total = lesson.steps.length + 1;
  return (
    <li className="relative flex gap-4 pb-5 last:pb-0">
      {last ? null : (
        <span aria-hidden="true" className="absolute top-8 bottom-0 left-[15px] w-0.5 bg-border">
          {done ? <span className={cn("block size-full bg-foreground", draw && "path-draw")} /> : null}
        </span>
      )}
      <span aria-hidden="true" className={cn("grid size-8 shrink-0 place-content-center rounded-full border-[1.5px] text-[14px] font-semibold", done ? "border-foreground bg-foreground text-background" : next || half ? "border-foreground" : "border-border text-muted-foreground")}>
        {done ? <CheckIcon className="size-4" strokeWidth={3} /> : n}
      </span>
      <div className="min-w-0 pt-0.5">
        <Link to={`/lesson/${lesson.id}`} className="font-serif text-[19px] leading-snug underline-offset-4 hover:underline">{lesson.title}</Link>
        <p className="text-[14px] text-muted-foreground">
          {done ? "Done" : half ? `Half finished, step ${Math.min(p.lessons[lesson.id]!.step, total)} of ${total}` : `${next ? "Next, about" : "About"} ${lesson.minutes} minutes`}
        </p>
      </div>
    </li>
  );
}

/** The written chapters as a path of lessons, and the names of the ones that do not exist yet. */
export function Path({ p, nextId, fresh = [] }: { p: Progress; nextId?: string; fresh?: string[] }) {
  return (
    <div className="grid gap-10 min-[900px]:grid-cols-[3fr_2fr] min-[900px]:gap-16">
      {CHAPTERS.filter((c) => c.ready).map((c) => {
        const lessons = LESSONS.filter((l) => l.chapter === c.id);
        return (
          <section key={c.id} aria-labelledby={`ch-${c.id}`}>
            <h2 id={`ch-${c.id}`} className="font-serif text-[24px] font-medium">{c.title}</h2>
            <p className="mb-5 text-muted-foreground">{c.text}</p>
            <ol>{lessons.map((l, i) => <Stop key={l.id} lesson={l} n={i + 1} p={p} next={l.id === nextId} last={i === lessons.length - 1} draw={fresh.includes(l.id)} />)}</ol>
          </section>
        );
      })}
      <section aria-labelledby="later">
        <h2 id="later" className="mt-1.5 mb-3 font-semibold">Not written yet</h2>
        <ul className="flex flex-col gap-3 text-muted-foreground">
          {CHAPTERS.filter((c) => !c.ready).map((c) => (
            <li key={c.id}>
              <p className="font-serif text-[17px]">{c.title}</p>
              <p className="text-[14px]">{c.text}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
