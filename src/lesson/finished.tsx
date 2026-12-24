import { useEffect, useRef } from "react";
import { Link } from "@/components/link";
import { Button } from "@/components/ui/button";
import { questionOf } from "@/content/questions";
import type { Lesson } from "@/content/types";
import { longDay } from "@/progress/logic";
import { useProgress, useSelect } from "@/lib/store";
import { useTitle } from "@/lib/title";
import { LessonBar } from "./bar";
import { allPipes } from "./logic";
import { PipeDiagram } from "./pipe";
import { CasesResult, Deeper, isDue, MainPoints, nextAfter, ReturnDay, Saved, useDue, YourAnswer } from "./what-you-have";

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
  // Only the boxes: the rings and the moving dot belong to the step that told that story.
  const boxes = allPipes(lesson).at(-1);
  const pipe = boxes && { show: boxes.show };
  const next = nextAfter(lesson, useProgress());

  const map = (
    <>
      {pipe ? <PipeDiagram pipe={pipe} /> : null}
      <section aria-labelledby="points">
        <h3 id="points" className="mb-2 font-semibold">The main points</h3>
        <MainPoints lesson={lesson} play={play} />
      </section>
    </>
  );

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
            <Button variant="ghost" className="max-sm:px-0" onClick={() => play(1)}>Play the lesson again</Button>
          </div>
          {due ? null : <ReturnDay question={question.id} />}
          <Saved />
        </header>

        {due ? (
          <>
            <section aria-label="Your answer"><YourAnswer question={question.id} text={text} /></section>
            <div>
              <details>
                <summary className="w-fit font-medium underline underline-offset-4">Show the lesson’s main points</summary>
                <div className="mt-4 flex flex-col gap-8">{map}<Deeper lesson={lesson} /></div>
              </details>
              <p className="mt-1 text-[14px] text-muted-foreground">They are closed today, because they would give away the cases that are due.</p>
            </div>
          </>
        ) : (
          <>
            {map}
            <section aria-label="Your answer" className="flex flex-col gap-5">
              {result ? <CasesResult right={result.got} of={result.of} /> : null}
              <YourAnswer question={question.id} text={text} />
            </section>
            <Deeper lesson={lesson} />
          </>
        )}
      </main>
    </div>
  );
}
