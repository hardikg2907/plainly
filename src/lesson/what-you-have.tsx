import { AnswerReview } from "@/components/answer-review";
import { Link } from "@/components/link";
import { RichText } from "@/components/rich-text";
import { Button } from "@/components/ui/button";
import { questionOf } from "@/content/questions";
import type { Lesson } from "@/content/types";
import { interviewPrompt } from "@/lib/ask";
import { backOn, dayKey } from "@/lib/dates";
import { plain } from "@/lib/markup";
import { type Progress, useProgress, useSelect } from "@/lib/store";
import { lessonsLeft } from "@/progress/logic";

/* The parts that the done screen and the finished page share, so that they look the same. */

export const isDue = (day: string | undefined) => day !== undefined && day <= dayKey();
export const useDue = (question: string) => useSelect((p) => p.due[question]?.day);

export const CasesResult = ({ right, of }: { right: number; of: number }) => <p className="font-serif text-[30px] leading-tight">You got {right} of {of} cases right.</p>;

export function ReturnDay({ question }: { question: string }) {
  const due = useDue(question);
  if (!due) return null;
  return (
    <p className="prose-teach">
      {isDue(due) ? <>The question is due now. <Link to="/check" className="underline underline-offset-4">Answer it now</Link>.</> : backOn(due)}
    </p>
  );
}

export const Saved = () => <p className="text-[14px] text-muted-foreground">✓ Saved in this browser.</p>;

/** The reader's words next to the strong answer. On a due day the strong answer would give the cases away. */
export function YourAnswer({ question: id, text }: { question: string; text: string }) {
  const question = questionOf(id);
  const due = useDue(id);
  if (isDue(due)) {
    return (
      <div>
        <h3 className="mb-2 text-[14px] font-semibold text-muted-foreground">Your words</h3>
        <p className="font-serif text-[18px] leading-relaxed break-words whitespace-pre-wrap">{text.trim() || "You wrote nothing this time."}</p>
        <p className="mt-3 text-muted-foreground">The strong answer is hidden today, because it would give away the cases that are due.</p>
      </div>
    );
  }
  return <AnswerReview parts={question.parts} answer={text} prompt={interviewPrompt(question.text, text, question.parts.map((p) => `${p.name}: ${plain(p.text)}`))} />;
}

/** The main point of each part. With `play`, a point opens its part of the lesson. */
export function MainPoints({ lesson, play }: { lesson: Lesson; play?: (step: number) => void }) {
  const points = lesson.steps.flatMap((s, i) => (s.kind === "show" ? [{ keep: s.keep, step: i + 1 }] : []));
  return (
    <ol className="flex flex-col divide-y border-y">
      {points.map((point, n) => {
        const row = (
          <>
            <span aria-hidden="true" className="w-5 shrink-0 text-muted-foreground">{n + 1}</span>
            <span><RichText text={point.keep} words={false} /></span>
          </>
        );
        const look = "flex w-full gap-3 py-3 text-left font-serif text-[19px] leading-snug";
        return <li key={point.step}>{play ? <button type="button" onClick={() => play(point.step)} className={`${look} hover:bg-accent/60`}>{row}</button> : <div className={look}>{row}</div>}</li>;
      })}
    </ol>
  );
}

export function Deeper({ lesson }: { lesson: Lesson }) {
  return (
    <section>
      <h3 className="mb-2 font-semibold">Go deeper</h3>
      <ul className="flex flex-col gap-3">
        {lesson.links.map((l) => (
          <li key={l.url}>
            <a href={l.url} target="_blank" rel="noopener noreferrer" className="font-serif text-[19px] underline underline-offset-4">{l.title}</a>
            <p className="text-[14px] text-muted-foreground">{l.type}, {l.length}, from {l.from}. {l.why}</p>
          </li>
        ))}
      </ul>
      <details className="mt-5">
        <summary className="w-fit text-[15px] text-muted-foreground">Sources</summary>
        <p className="mt-3 text-[14px] text-muted-foreground">The facts in this lesson come from these pages. We measured the numbers about Deskly ourselves.</p>
        <ul className="mt-3 flex flex-col gap-3">
          {lesson.sources.map((s) => (
            <li key={s.url}>
              <a href={s.url} target="_blank" rel="noopener noreferrer" className="text-[15px] underline underline-offset-4">{s.title}</a>
              <p className="text-[14px] text-muted-foreground">{s.from}, {s.year}. {s.backs}</p>
            </li>
          ))}
        </ul>
      </details>
    </section>
  );
}

/** The same lesson that Today offers, so that the two pages agree. */
export const nextAfter = (lesson: Lesson, p: Progress) => lessonsLeft(p).find((l) => l.id !== lesson.id);

export function Onward({ lesson }: { lesson: Lesson }) {
  const next = nextAfter(lesson, useProgress());
  return (
    <div className="flex flex-wrap gap-3 pb-6">
      {next ? <Button asChild><Link to={`/lesson/${next.id}`}>Next: {next.title}</Link></Button> : null}
      <Button asChild variant={next ? "outline" : "default"}><Link to="/">Back to Today</Link></Button>
    </div>
  );
}
