import { ArrowRightIcon, CircleCheckIcon } from "lucide-react";
import { Link } from "@/components/link";
import { Button } from "@/components/ui/button";
import { questionOf } from "@/content/questions";
import type { Lesson } from "@/content/types";
import { RoundButton, RoundLine, useRoundState } from "@/follow/way-in";
import { useProgress, useSelect } from "@/lib/store";
import { useTitle } from "@/lib/title";
import { longDay } from "@/progress/logic";
import { LessonBar } from "./bar";
import { Boxes } from "./picture";
import type { LessonPart } from "./parts";
import { placeAtEnd } from "./place";
import { Screen } from "./screen";
import { CasesResult, Closed, Deeper, isDue, MainPoints, nextAfter, ReturnDay, Saved, Top, useDue, YourAnswer } from "./what-you-have";

/** What the reader has after a lesson. `play` opens the player at a step, or where a replay stopped. */
export function Finished({ lesson, play }: { lesson: Lesson; play: (step?: number, stage?: LessonPart["stage"]) => void }) {
  const question = questionOf(lesson.question);
  const done = useSelect((p) => p.lessons[lesson.id]!.done!);
  const stopped = useSelect((p) => p.lessons[lesson.id]!.step);
  const marks = useSelect((p) => p.marks[lesson.question]);
  const due = isDue(useDue(question.id));
  useTitle(lesson.title);

  // The newest words, and the newest result that the site marked. Older marks have no result.
  const text = marks?.at(-1)?.text ?? "";
  const result = marks?.findLast((m) => m.cases);
  const next = nextAfter(lesson, useProgress());
  const round = ["new", "half"].includes(useRoundState(lesson));

  const points = (
    <section aria-labelledby="points">
      <h3 id="points" className="type-section">The main points</h3>
      <p className="type-body mb-3 text-muted-foreground">Each one opens its part of the lesson.</p>
      <MainPoints lesson={lesson} play={play} />
    </section>
  );

  return (
    <Screen bar={<LessonBar lesson={lesson} place={placeAtEnd(lesson)} closed={due ? "The parts are closed until you have answered the question that is back today." : undefined} onJump={(part) => play(part.step, part.stage)} />}>
      <main className="lesson-page">
        <Top picture={due ? undefined : <Boxes lesson={lesson} />}>
          <p className="type-label flex items-center gap-2 font-medium text-muted-foreground"><CircleCheckIcon aria-hidden="true" className="size-[1.125rem] text-good" />You finished this lesson on {longDay(done)}.</p>
          <h2 tabIndex={-1} className="type-next text-pretty max-[899px]:text-[1.625rem]">{question.text}</h2>
          <div className="flex flex-wrap items-center gap-3">
            {due ? <Button asChild size="lg"><Link to="/check">Answer it now<ArrowRightIcon /></Link></Button>
              : round ? <RoundButton lesson={lesson} />
              : next ? <Button asChild size="lg" className="h-auto min-h-12 max-w-full shrink py-2 whitespace-normal"><Link to={`/lesson/${next.id}`}>Next: {next.title}<ArrowRightIcon /></Link></Button>
                : <Button asChild size="lg"><Link to="/">Back to the course</Link></Button>}
            {round && next ? <Button asChild variant="outline" size="lg" className="h-auto min-h-12 max-w-full shrink py-2 whitespace-normal"><Link to={`/lesson/${next.id}`}>Next: {next.title}</Link></Button> : null}
            {stopped > 0 ? <Button variant="outline" size="lg" onClick={() => play()}>Continue where you stopped</Button> : null}
            <Button variant="ghost" size="lg" onClick={() => play(1)}>Play the lesson again</Button>
          </div>
          <RoundLine lesson={lesson} />
          {due ? null : <ReturnDay question={question.id} />}
        </Top>

        <div className="lesson-more">
          {due ? (
            <>
              <section aria-label="Your answer"><YourAnswer question={question.id} text={text} /></section>
              <div>
                <Closed title="Show the lesson’s main points">
                  <div className="flex flex-col gap-10"><Boxes lesson={lesson} />{points}<Deeper lesson={lesson} /></div>
                </Closed>
                <p className="type-label mt-3 text-muted-foreground">They are closed today, because they would give away the cases that are due.</p>
              </div>
            </>
          ) : (
            <>
              {points}
              <section aria-label="Your answer" className="flex flex-col gap-4">
                {result ? <CasesResult right={result.got} of={result.of} /> : null}
                <YourAnswer question={question.id} text={text} />
              </section>
              <Deeper lesson={lesson} />
            </>
          )}
          <Saved />
        </div>
      </main>
    </Screen>
  );
}
