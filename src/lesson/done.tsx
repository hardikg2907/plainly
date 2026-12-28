import { ArrowRightIcon } from "lucide-react";
import { Suspense, use } from "react";
import { Link } from "@/components/link";
import { Button } from "@/components/ui/button";
import type { Lesson } from "@/content/types";
import { useProgress } from "@/lib/store";
import { loadLessonWords } from "./lesson-words";
import { SoundOffer } from "@/sound/offer";
import { useStudyMoment } from "@/streak/use-moment";
import { type LessonPart, partList } from "./parts";
import { Builds, Further, isDue, MainPoints, nextAfter, Practise, ReturnDay, Saved, Top, useDue } from "./what-you-have";

interface Props { lesson: Lesson; right: number; of: number; onJump: (part: LessonPart) => void }
/** The end of a lesson: the result, what the reader built, the way on, and then everything that they take along. */
export function Done({ lesson, right, of, onJump }: Props) {
  // On a due day the main points would give the cases away.
  const due = isDue(useDue(lesson.question));
  const next = nextAfter(lesson, useProgress());
  const moment = useStudyMoment();
  return (
    <main className="lesson-page">
      <Top moment={moment}>
        <p className="type-label font-medium text-muted-foreground">Lesson finished</p>
        <h2 tabIndex={-1} id="ask" className="type-step lesson-title -mt-2 text-balance">You got {right}{"\u00a0"}of{"\u00a0"}{of} cases right.</h2>
        <p className="type-teach text-pretty">{right >= 2 ? "You can use these ideas in a situation that the lesson did not show." : "These ideas need one more look. You find the main points below."}</p>
        <Builds lesson={lesson} onOpen={(step) => onJump(partList(lesson).find((x) => x.step === step)!)} />
        <div className="flex flex-wrap items-center gap-3">
          {next ? <Button asChild size="lg" className="h-auto min-h-12 max-w-full shrink py-2 whitespace-normal"><Link to={`/lesson/${next.id}`}>Next: {next.title}<ArrowRightIcon /></Link></Button> : null}
          <Button asChild size="lg" variant={next ? "ghost" : "default"}><Link to="/course">Back to the course</Link></Button>
        </div>
        <ReturnDay question={lesson.question} />
      </Top>

      <div className="lesson-more">
        <SoundOffer />
        {right >= 2 || due ? null : (
          <section aria-labelledby="points">
            <h3 id="points" className="type-section mb-3">Read the main points again</h3>
            <MainPoints lesson={lesson} />
          </section>
        )}
        <Further lesson={lesson} />
        {/* It stands far down the page, so the reader does not see it arrive. */}
        <Suspense><Words lesson={lesson.id} /></Suspense>
        {due ? null : <Practise question={lesson.question} />}
        <Saved />
      </div>
    </main>
  );
}

function Words({ lesson }: { lesson: string }) {
  const words = use(loadLessonWords(lesson));
  return words.length ? (
    <section>
      <h3 className="type-section mb-1">Words from this lesson</h3>
      <dl className="grid gap-x-12 min-[700px]:grid-cols-2">
        {words.map((w) => <div key={w.id} className="border-b py-3.5"><dt className="type-row">{w.name}</dt><dd className="type-body text-muted-foreground">{w.text}</dd></div>)}
      </dl>
    </section>
  ) : null;
}
