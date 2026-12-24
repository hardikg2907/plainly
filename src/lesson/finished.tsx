import { useEffect, useRef } from "react";
import { Link } from "@/components/link";
import { RichText } from "@/components/rich-text";
import { Button } from "@/components/ui/button";
import { questionOf } from "@/content/questions";
import type { Lesson } from "@/content/types";
import { longDay } from "@/progress/logic";
import { useSelect } from "@/lib/store";
import { useTitle } from "@/lib/title";
import { LessonBar } from "./bar";
import { PipeDiagram } from "./pipe";
import { CasesResult, Deeper, isDue, nextAfter, ReturnDay, Saved, useDue, YourAnswer } from "./what-you-have";

/** What the reader has after a lesson. `play` opens the player at a step, or where a replay stopped. */
export function Finished({ lesson, play }: { lesson: Lesson; play: (step?: number) => void }) {
  const question = questionOf(lesson.question);
  const done = useSelect((p) => p.lessons[lesson.id]!.done!);
  const stopped = useSelect((p) => p.lessons[lesson.id]!.step);
  const marks = useSelect((p) => p.marks[lesson.question]);
  const due = isDue(useDue(question.id));
  const heading = useRef<HTMLHeadingElement>(null);
  useTitle(lesson.title);
  // A block body, because newer browsers return a promise from scrollTo.
  useEffect(() => { window.scrollTo(0, 0); }, []);

  // The newest words, and the newest result that the site marked. Older marks have no result.
  const text = marks?.at(-1)?.text ?? "";
  const result = marks?.findLast((m) => m.cases);
  const pipe = lesson.steps.map((s) => s.pipeAfter ?? s.pipe).findLast((p) => p !== undefined);
  const points = lesson.steps.flatMap((s, i) => (s.keep ? [{ keep: s.keep, step: i + 1 }] : []));
  const next = nextAfter(lesson);

  return (
    <div className="flex min-h-dvh flex-col">
      <LessonBar title={lesson.title} done={1} total={1} />
      <main className="mx-auto flex w-full max-w-4xl animate-fade flex-col gap-10 px-5 py-8">
        <header className="flex flex-col gap-4">
          <p className="text-[14px] text-muted-foreground">You finished this lesson on {longDay(done)}.</p>
          <h2 ref={heading} tabIndex={-1} className="max-w-[28em] font-serif text-[26px] leading-snug font-medium min-[900px]:text-[30px]">{question.text}</h2>
          <div className="flex flex-wrap items-center gap-3">
            {due ? <Button asChild><Link to="/check">Answer it now</Link></Button>
              : next ? <Button asChild><Link to={`/lesson/${next.id}`}>Next: {next.title}</Link></Button>
                : <Button asChild><Link to="/">Back to Today</Link></Button>}
            {stopped > 0 ? <Button variant="outline" onClick={() => play()}>Continue where you stopped</Button> : null}
            <Button variant="ghost" onClick={() => play(1)}>Play the lesson again</Button>
          </div>
          {due ? <p className="prose-teach">The question is due now.</p> : <ReturnDay question={question.id} />}
          <Saved />
        </header>

        {pipe ? <PipeDiagram pipe={pipe} /> : null}

        {points.length ? (
          <section aria-labelledby="points">
            <h3 id="points" className="mb-2 font-semibold">The main points</h3>
            <ol className="flex flex-col divide-y border-y">
              {points.map((point, n) => (
                <li key={point.step}>
                  <button type="button" onClick={() => play(point.step)} className="flex w-full gap-3 py-3 text-left font-serif text-[19px] leading-snug hover:bg-accent/60">
                    <span aria-hidden="true" className="w-5 shrink-0 text-muted-foreground">{n + 1}</span>
                    <span><RichText text={point.keep} words={false} /></span>
                  </button>
                </li>
              ))}
            </ol>
          </section>
        ) : null}

        <section aria-label="Your answer" className="flex flex-col gap-5">
          {result ? <CasesResult right={result.got} of={result.of} /> : null}
          <YourAnswer question={question.id} text={text} />
        </section>

        <Deeper lesson={lesson} />
      </main>
    </div>
  );
}
