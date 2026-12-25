import { ArrowRightIcon } from "lucide-react";
import { Link } from "@/components/link";
import { RichText } from "@/components/rich-text";
import { Button } from "@/components/ui/button";
import { questionOf } from "@/content/questions";
import type { Lesson } from "@/content/types";
import { WORDS } from "@/content/words";
import { useProgress } from "@/lib/store";
import { FIRST_LESSON } from "@/search/first-lesson";
import { useStudyMoment } from "@/streak/use-moment";
import { Boxes } from "./picture";
import { Closed, Deeper, isDue, MainPoints, nextAfter, ReturnDay, Saved, Top, useDue, YourAnswer } from "./what-you-have";

/** The end of a lesson: the result, the way on, and then everything that the reader takes along. */
export function Done({ lesson, right, of, text }: { lesson: Lesson; right: number; of: number; text: string }) {
  const question = questionOf(lesson.question);
  // On a due day the main points would give the cases away.
  const due = isDue(useDue(question.id));
  const next = nextAfter(lesson, useProgress());
  const moment = useStudyMoment();
  const words = WORDS.filter((w) => FIRST_LESSON.get(w.id) === lesson);
  return (
    <main className="lesson-page">
      <Top picture={due ? undefined : <Boxes lesson={lesson} draw />} moment={moment}>
        <p className="type-label font-medium text-muted-foreground">Lesson finished</p>
        <h2 tabIndex={-1} id="ask" className="type-step lesson-title -mt-2 text-balance">You got {right}{"\u00a0"}of{"\u00a0"}{of} cases right.</h2>
        <p className="type-teach text-pretty">{right >= 2 ? <>You can now answer a new interview question: “{question.text}”</> : "These ideas need one more look. You find the main points below."}</p>
        <div className="flex flex-wrap items-center gap-3">
          {next ? <Button asChild size="lg" className="h-auto min-h-12 max-w-full shrink py-2 whitespace-normal"><Link to={`/lesson/${next.id}`}>Next: {next.title}<ArrowRightIcon /></Link></Button> : null}
          <Button asChild size="lg" variant={next ? "ghost" : "default"}><Link to="/">Back to the course</Link></Button>
        </div>
        <ReturnDay question={question.id} />
      </Top>

      <div className="lesson-more">
        {right >= 2 || due ? null : (
          <section aria-labelledby="points">
            <h3 id="points" className="type-section mb-3">Read the main points again</h3>
            <MainPoints lesson={lesson} />
          </section>
        )}
        {words.length ? (
          <section>
            <h3 className="type-section mb-1">Words from this lesson</h3>
            <dl className="grid gap-x-12 min-[700px]:grid-cols-2">
              {words.map((w) => <div key={w.id} className="border-b py-3.5"><dt className="type-row">{w.name}</dt><dd className="type-body text-muted-foreground">{w.text}</dd></div>)}
            </dl>
          </section>
        ) : null}
        <section>
          <h3 className="type-section">Two follow-up questions</h3>
          <p className="type-body mb-2 text-muted-foreground">Interviewers often ask these next. Think of your answer first, and then open it.</p>
          {question.more.map((m) => <Closed key={m.q} title={m.q}><p className="max-w-[65ch] text-[1.0625rem] leading-relaxed text-muted-foreground"><RichText text={m.a} /></p></Closed>)}
        </section>
        <section>
          <Closed title="Your words and the strong answer"><YourAnswer question={question.id} text={text} /></Closed>
        </section>
        <Deeper lesson={lesson} />
        <Saved />
      </div>
    </main>
  );
}
