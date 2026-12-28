import { ArrowRightIcon, CircleCheckIcon } from "lucide-react";
import { use } from "react";
import { Link } from "@/components/link";
import { Button } from "@/components/ui/button";
import { loadQuestion } from "@/content/load-question";
import type { Lesson } from "@/content/types";
import { useProgress, useSelect } from "@/lib/store";
import { useTitle } from "@/lib/title";
import { longDay } from "@/progress/logic";
import { LessonBar } from "./bar";
import { placeAtEnd } from "./place";
import { Screen } from "./screen";
import { Closed } from "./closed";
import { Builds, CasesResult, Further, isDue, MainPoints, nextAfter, Practise, ReturnDay, Saved, Top, useDue } from "./what-you-have";

/** What the reader has after a lesson. `play` opens the player at a step, or where a replay stopped. */
export function Finished({ lesson, play }: { lesson: Lesson; play: (step?: number) => void }) {
  const done = useSelect((p) => p.lessons[lesson.id]!.done!);
  const stopped = useSelect((p) => p.lessons[lesson.id]!.step);
  const marks = useSelect((p) => p.marks[lesson.question]);
  const due = isDue(useDue(lesson.question));
  useTitle(lesson.title);

  // The newest result that the site marked. Older marks have no result.
  const result = marks?.findLast((m) => m.cases);
  const next = nextAfter(lesson, useProgress());

  const points = (
    <section aria-labelledby="points">
      <h3 id="points" className="type-section">The main points</h3>
      <p className="type-body mb-3 text-muted-foreground">Each one opens its part of the lesson.</p>
      <MainPoints lesson={lesson} play={play} />
    </section>
  );

  return (
    <Screen bar={<LessonBar lesson={lesson} place={placeAtEnd(lesson)} closed={due ? "The parts are closed until you have answered the question that is back today." : undefined} onJump={(part) => play(part.step)} />}>
      <main className="lesson-page">
        <Top side={due ? undefined : points}>
          <p className="type-label flex items-center gap-2 font-medium text-muted-foreground"><CircleCheckIcon aria-hidden="true" className="size-[1.125rem] text-good" />You finished this lesson on {longDay(done)}.</p>
          <div>
            <h2 tabIndex={-1} className="type-next text-pretty max-[899px]:text-[1.625rem]">{due ? use(loadQuestion(lesson.question))!.text : lesson.title}</h2>
            {due ? null : <p className="type-teach mt-1.5 text-muted-foreground">{lesson.line}</p>}
          </div>
          {due ? null : <Builds lesson={lesson} onOpen={play} />}
          <div className="flex flex-wrap items-center gap-3">
            {due ? <Button asChild size="lg"><Link to="/check">Answer it now<ArrowRightIcon /></Link></Button>
              : next ? <Button asChild size="lg" className="h-auto min-h-12 max-w-full shrink py-2 whitespace-normal"><Link to={`/lesson/${next.id}`}>Next: {next.title}<ArrowRightIcon /></Link></Button>
                : <Button asChild size="lg"><Link to="/course">Back to the course</Link></Button>}
            {stopped ? <Button variant="outline" size="lg" onClick={() => play()}>Continue where you stopped</Button> : null}
            <Button variant="ghost" size="lg" onClick={() => play(1)}>Play the lesson again</Button>
          </div>
          {due ? null : <ReturnDay question={lesson.question} />}
        </Top>

        <div className="lesson-more">
          {due ? (
            <div>
              <Closed title="Show the lesson’s main points">
                <div className="flex flex-col gap-10">{points}<Further lesson={lesson} /></div>
              </Closed>
              <p className="type-label mt-3 text-muted-foreground">They are closed today, because they would give away the cases that are due.</p>
            </div>
          ) : (
            <>
              {result ? <CasesResult right={result.got} of={result.of} /> : null}
              <Further lesson={lesson} />
              <Practise question={lesson.question} />
            </>
          )}
          <Saved />
        </div>
      </main>
    </Screen>
  );
}
