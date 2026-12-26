import { ChevronRightIcon, CircleCheckIcon, CircleDashedIcon, ExternalLinkIcon, RotateCcwIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "@/components/link";
import { RichText } from "@/components/rich-text";
import { isHidden } from "@/content/outline";
import type { Lesson, Link as LinkType } from "@/content/types";
import { backOn, dayKey } from "@/lib/dates";
import { type Progress, useSelect } from "@/lib/store";
import { cn } from "@/lib/utils";
import { lessonsLeft, stateOf } from "@/progress/logic";

/* The parts that the done screen and the finished page share, so that they look the same. */

export const isDue = (day: string | undefined) => day !== undefined && day <= dayKey();
/** The question of a hidden lesson is not on the check page, so no page says that it comes back. */
export const useDue = (question: string) => useSelect((p) => (isHidden(question) ? undefined : p.due[question]?.day));

/** The first part of the page: words at the left, and what the reader keeps at the right. It is high enough to stand alone. A `moment` takes the right side. */
export const Top = ({ children, side, moment }: { children: ReactNode; side?: ReactNode; moment?: ReactNode }) => (
  <div className={cn("lesson-top", moment ? "lesson-top-two lesson-top-moment" : side ? "lesson-top-two" : undefined)}>
    <div className="lesson-top-text"><div className="flex flex-col gap-5">{children}</div></div>
    {moment ? <div className="lesson-top-stage">{moment}</div> : side ? <div className="lesson-top-picture"><div className="lesson-inner">{side}</div></div> : null}
  </div>
);

/** A section that opens on a press. The arrow turns, so it looks like something to open. One can stand inside another, so the arrow looks only at its own. */
export const Closed = ({ title, children, quiet }: { title: ReactNode; children: ReactNode; quiet?: boolean }) => (
  <details className="border-b">
    <summary className={cn("flex list-none items-center gap-3 rounded-md py-4 hover:text-primary-ink [&::-webkit-details-marker]:hidden", quiet ? "type-label text-muted-foreground" : "type-row")}>
      <ChevronRightIcon aria-hidden="true" className="size-5 shrink-0 text-muted-foreground transition-transform duration-150 [[open]>summary>&]:rotate-90" />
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

/** What the reader built, or the way to a build that still waits. */
export function Builds({ lesson, onOpen }: { lesson: Lesson; onOpen: (step: number) => void }) {
  const built = useSelect((p) => p.builds[lesson.id]), gaps = useSelect((p) => p.gaps[lesson.id]);
  return lesson.steps.map((s, i) => {
    if (s.kind !== "build") return null;
    const how = built?.[s.id], parts = s.parts?.length ?? 0, saved = gaps?.[s.id];
    // With help in some parts, the rest is still the reader's own work.
    const helped = how === "shown" && saved && parts > 0 && saved.right.length >= parts && saved.shown.length < parts ? saved.shown.length : 0;
    const Icon = how === "passed" || helped ? CircleCheckIcon : CircleDashedIcon;
    return (
      <p key={s.id} className="type-body flex items-start gap-2.5">
        <Icon aria-hidden="true" className={cn("mt-[0.1875rem] size-[1.125rem] shrink-0", how === "passed" || helped ? "text-good" : "text-muted-foreground")} />
        <span>{how === "passed" ? <>You built: {s.title}</> : helped ? <>You built: {s.title}, with help in {helped} of its {parts} parts</> : <>{how === "shown" ? "You read the solution. You can still build it yourself:" : "Not built yet:"} <button type="button" onClick={() => onOpen(i + 1)} className="rounded-sm text-left font-medium text-primary-ink underline underline-offset-4 hover:text-foreground">{s.title}</button></>}</span>
      </p>
    );
  });
}

export const Practise = ({ question }: { question: string }) => <p><Link to={`/interview/${question}`} className="type-body text-muted-foreground underline underline-offset-4 hover:text-foreground">Practise this in an interview</Link></p>;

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

export const Outside = ({ url, children }: { url: string; children: ReactNode }) => (
  <a href={url} target="_blank" rel="noopener noreferrer" className="font-medium text-primary-ink underline underline-offset-4 hover:text-foreground">
    {children}<ExternalLinkIcon aria-hidden="true" className="ml-1.5 inline size-4 align-[-0.125rem]" /><span className="sr-only"> (new tab)</span>
  </a>
);

const DO: Record<LinkType["type"], string> = { Video: "Watch", Article: "Read", Course: "Do", Paper: "Read", Docs: "Read" };
/** What each source adds, which part of it is worth the time, and a question to read it with. */
export function Further({ lesson }: { lesson: Lesson }) {
  return (
    <section>
      <h3 className="type-section mb-3">Go further</h3>
      <ul className="mb-3 flex max-w-[65ch] flex-col gap-6">
        {lesson.links.map((l) => (
          <li key={l.url} className="text-[1.0625rem]">
            <Outside url={l.url}>{l.title}</Outside>
            <p className="type-label mt-0.5 text-muted-foreground">{l.type}{l.level ? `, ${l.level.toLowerCase()}` : ""}, {l.length}, from {l.from}</p>
            <p className="mt-1 text-pretty">{l.why}</p>
            {l.part ? <p className="mt-1 text-pretty"><b className="font-semibold">{DO[l.type]}:</b> {l.part}</p> : null}
            {l.ask ? <p className="mt-1 text-pretty"><b className="font-semibold">Find out:</b> {l.ask}</p> : null}
          </li>
        ))}
      </ul>
      <Closed title="Sources" quiet>
        <p className="type-label text-muted-foreground">The facts in this lesson come from these pages. Deskly is our example shop. Where a lesson says “in our test”, we measured the numbers ourselves.</p>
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
