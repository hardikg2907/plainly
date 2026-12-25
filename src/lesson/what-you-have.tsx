import { ChevronRightIcon, ExternalLinkIcon, RotateCcwIcon } from "lucide-react";
import type { ReactNode } from "react";
import { AnswerReview } from "@/components/answer-review";
import { Link } from "@/components/link";
import { RichText } from "@/components/rich-text";
import { questionOf } from "@/content/questions";
import type { Lesson } from "@/content/types";
import { interviewPrompt } from "@/lib/ask";
import { backOn, dayKey } from "@/lib/dates";
import { plain } from "@/lib/markup";
import { type Progress, useSelect } from "@/lib/store";
import { cn } from "@/lib/utils";
import { lessonsLeft, stateOf } from "@/progress/logic";

/* The parts that the done screen and the finished page share, so that they look the same. */

export const isDue = (day: string | undefined) => day !== undefined && day <= dayKey();
export const useDue = (question: string) => useSelect((p) => p.due[question]?.day);

/** The first part of the page: words at the left, the finished diagram at the right. It is high enough to stand alone. A `moment` takes the place of the diagram. */
export const Top = ({ children, picture, moment }: { children: ReactNode; picture?: ReactNode; moment?: ReactNode }) => (
  <div className={cn("lesson-top", moment ? "lesson-top-two lesson-top-moment" : picture ? "lesson-top-two" : undefined)}>
    <div className="lesson-top-text"><div className="flex flex-col gap-5">{children}</div></div>
    {moment ? <div className="lesson-top-stage">{moment}</div> : picture ? <div className="lesson-top-picture"><div className="lesson-inner">{picture}</div></div> : null}
  </div>
);

/** A section that opens on a press. The arrow turns, so it looks like something to open. */
export const Closed = ({ title, children, quiet }: { title: ReactNode; children: ReactNode; quiet?: boolean }) => (
  <details className="group border-b">
    <summary className={cn("flex list-none items-center gap-3 rounded-md py-4 hover:text-primary-ink [&::-webkit-details-marker]:hidden", quiet ? "type-label text-muted-foreground" : "type-row")}>
      <ChevronRightIcon aria-hidden="true" className="size-5 shrink-0 text-muted-foreground transition-transform duration-150 group-open:rotate-90" />
      <span>{title}</span>
    </summary>
    <div className="pb-6 pl-8 max-[599px]:pl-0">{children}</div>
  </details>
);

export const CasesResult = ({ right, of }: { right: number; of: number }) => <p className="type-section">You got {right} of {of} cases right.</p>;

export function ReturnDay({ question }: { question: string }) {
  const due = useDue(question);
  const known = useSelect((p) => stateOf(p, question) === "remembered");
  if (!due) return null;
  return (
    <p className="type-body flex items-start gap-2.5 text-muted-foreground">
      <RotateCcwIcon aria-hidden="true" className="mt-[0.1875rem] size-[1.125rem] shrink-0" />
      <span>{isDue(due) ? <>The question is due now. <Link to="/check" className="font-medium text-primary-ink underline underline-offset-4">Answer it now</Link>.</> : `${backOn(due)} ${known ? "It counts as remembered now." : "It counts as remembered when you get all three right."}`}</span>
    </p>
  );
}

export const Saved = () => <p className="type-small text-muted-foreground">Saved in this browser.</p>;

/** The reader's words next to the strong answer. On a due day the strong answer would give the cases away. */
export function YourAnswer({ question: id, text }: { question: string; text: string }) {
  const question = questionOf(id);
  const due = useDue(id);
  if (isDue(due)) {
    return (
      <div className="max-w-2xl">
        <h3 className="type-label mb-2 font-semibold text-muted-foreground">Your words</h3>
        <p className="text-[1.0625rem] leading-relaxed break-words whitespace-pre-wrap">{text.trim() || "You wrote nothing this time."}</p>
        <p className="mt-3 text-muted-foreground">The strong answer is hidden today, because it would give away the cases that are due.</p>
      </div>
    );
  }
  return <AnswerReview parts={question.parts} answer={text} prompt={interviewPrompt(question.text, text, question.parts.map((p) => `${p.name}: ${plain(p.text)}`))} />;
}

/** The main point of each part. With `play`, a point is a link that opens its part of the lesson. */
export function MainPoints({ lesson, play }: { lesson: Lesson; play?: (step: number) => void }) {
  const points = lesson.steps.flatMap((s, i) => (s.kind === "show" ? [{ keep: s.keep, step: i + 1 }] : []));
  const look = "flex w-full items-start gap-4 py-3.5 text-left text-[1.0625rem] leading-normal";
  return (
    <ol className="flex flex-col divide-y border-y">
      {points.map((point, n) => {
        const number = <span aria-hidden="true" className="w-4 shrink-0 font-semibold text-muted-foreground">{n + 1}</span>;
        const words = <RichText text={point.keep} words={false} />;
        return (
          <li key={point.step}>
            {play ? (
              <button type="button" onClick={() => play(point.step)} className={cn(look, "group rounded-md transition-colors hover:bg-primary-soft")}>
                {number}
                <span className="flex-1 font-medium text-primary-ink underline decoration-primary-ink/40 underline-offset-4 group-hover:decoration-primary-ink">{words}</span>
                <ChevronRightIcon aria-hidden="true" className="mt-[0.1875rem] mr-2 size-5 shrink-0 text-primary-ink" />
              </button>
            ) : <div className={look}>{number}<span>{words}</span></div>}
          </li>
        );
      })}
    </ol>
  );
}

const Outside = ({ url, children }: { url: string; children: ReactNode }) => (
  <a href={url} target="_blank" rel="noopener noreferrer" className="font-medium text-primary-ink underline underline-offset-4 hover:text-foreground">
    {children}<ExternalLinkIcon aria-hidden="true" className="ml-1.5 inline size-4 align-[-0.125rem]" /><span className="sr-only"> (new tab)</span>
  </a>
);

export function Deeper({ lesson }: { lesson: Lesson }) {
  return (
    <section>
      <h3 className="type-section mb-3">Go deeper</h3>
      <ul className="mb-3 flex flex-col gap-4">
        {lesson.links.map((l) => (
          <li key={l.url} className="text-[1.0625rem]">
            <Outside url={l.url}>{l.title}</Outside>
            <p className="type-label text-muted-foreground">{l.type}, {l.length}, from {l.from}. {l.why}</p>
          </li>
        ))}
      </ul>
      <Closed title="Sources" quiet>
        <p className="type-label text-muted-foreground">The facts in this lesson come from these pages. We measured the numbers about Deskly ourselves.</p>
        <ul className="mt-4 flex flex-col gap-4">
          {lesson.sources.map((s) => (
            <li key={s.url} className="type-body">
              <Outside url={s.url}>{s.title}</Outside>
              <p className="type-label text-muted-foreground">{s.from}, {s.year}. {s.backs}</p>
            </li>
          ))}
        </ul>
      </Closed>
    </section>
  );
}

/** The same lesson that the course page offers, so that the two pages agree. */
export const nextAfter = (lesson: Lesson, p: Progress) => lessonsLeft(p).find((l) => l.id !== lesson.id);
