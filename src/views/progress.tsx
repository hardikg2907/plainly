import { BrainIcon, ChevronDownIcon, CircleDashedIcon, CircleDotDashedIcon, CircleDotIcon, type LucideIcon, RotateCcwIcon } from "lucide-react";
import { useState } from "react";
import { Field } from "@/components/field";
import { Link } from "@/components/link";
import { Page } from "@/components/page";
import { Button } from "@/components/ui/button";
import { PROJECT_LINES, QUESTION_LINES as QUESTIONS } from "@/content/lines";
import { CHAPTER_LIST as CHAPTERS, LESSON_LIST as LESSONS, PLANNED_QUESTIONS } from "@/content/outline";
import type { Look } from "@/home/iso";
import { type Layer, Stack } from "@/home/stack";
import { dayKey, sayDay } from "@/lib/dates";
import { get, lastCold, type Progress as Saved, useProgress } from "@/lib/store";
import { cn } from "@/lib/utils";
import { BeforeAfter } from "@/progress/before-after";
import { answersOf, chapterCount, CHECK_MINUTES, count, dueIds, finished, lessonsIn, lessonsLeft, READY_IDS, remembered, rememberedLine, type State, STATE_NAMES, stateOf, waitingIds } from "@/progress/logic";
import { Right, SaveWarning } from "@/progress/parts";
import { RememberedLine } from "@/progress/remembered-line";
import { SavedData } from "@/progress/saved-data";
import { StudyCalendar } from "@/streak/calendar";

type Question = (typeof QUESTIONS)[number];

/** The question whose newest answer is the most recent, so the page opens with then and now. */
const freshest = (p: Saved) => READY_IDS.filter((q) => answersOf(p, q).length > 1).sort((a, b) => answersOf(p, b).at(-1)!.day.localeCompare(answersOf(p, a).at(-1)!.day))[0];

const SIGNS: Record<State, { icon: LucideIcon; look: string }> = {
  new: { icon: CircleDashedIcon, look: "text-muted-foreground" },
  started: { icon: CircleDotDashedIcon, look: "text-foreground" },
  learned: { icon: CircleDotIcon, look: "text-foreground" },
  remembered: { icon: BrainIcon, look: "text-primary-ink" },
  unwritten: { icon: CircleDashedIcon, look: "text-muted-foreground" },
};

/** A count, and the colour that it has in the picture. */
function Big({ look, n, of, name, text }: { look: string; n: number; of: number; name: string; text: string }) {
  return (
    <div>
      <p className="flex items-baseline gap-2.5"><b className="text-[4rem] leading-none font-bold tracking-[-0.04em]">{n}</b><span className="type-row">of {of} {name}</span></p>
      <p className="mt-2 flex gap-2.5 text-hero-muted"><span aria-hidden="true" className={cn("mt-1 size-4 shrink-0 rounded-[0.25rem]", look)} />{text}</p>
    </div>
  );
}

const LOOKS: Record<State, Look> = { unwritten: "plan", new: "plan", started: "ready", learned: "done", remembered: "white" };
/** Every written chapter, with the lessons in the colour of their state. */
function Course({ p }: { p: Saved }) {
  const { n, of } = finished(p), back = dueIds(p);
  return (
    <Field>
      <section aria-label="Your course" className="grid items-end gap-x-12 gap-y-10 min-[1100px]:grid-cols-[15rem_minmax(0,1fr)]">
        <div className="grid gap-8 self-center min-[600px]:max-[1099px]:grid-cols-2">
          <Big look="bg-[#c3d1ff]" n={n} of={of} name="finished" text="Lessons that you have done." />
          <Big look="bg-white" n={remembered(p)} of={READY_IDS.length} name="remembered" text="Questions with all three cases right on the last return day." />
        </div>
        <div className="grid items-end gap-x-6 gap-y-10 min-[700px]:grid-cols-2">
          {CHAPTERS.filter((c) => c.ready).map((c) => {
            const layers: Layer[] = lessonsIn(c.id).map((l) => { const s = stateOf(p, l.question); return { id: l.id, title: l.title, look: LOOKS[s], note: back.includes(l.question) ? "back today" : s === "started" ? "started" : undefined }; });
            const { done, of } = chapterCount(p, c.id);
            return <div key={c.id}><Stack chapter={c.id} layers={layers} /><p className="mt-2"><Link to={`/chapter/${c.id}`} className="field-link type-row">{c.title}</Link> <span className="ml-2 text-hero-muted">{done} of {of}</span></p></div>;
          })}
        </div>
      </section>
    </Field>
  );
}

function Row({ q, p, open }: { q: Question; p: Saved; open: boolean }) {
  const lesson = LESSONS.find((l) => l.question === q.id)!;
  const state = stateOf(p, q.id), cold = lastCold(p, q.id), due = p.due[q.id], answers = answersOf(p, q.id);
  const { icon: Icon, look } = SIGNS[state], now = due !== undefined && due.day <= dayKey();
  return (
    <li>
      <details open={open} className="group">
        <summary className="press grid list-none grid-cols-[1.375rem_minmax(0,1fr)_1.25rem] items-center gap-x-4 gap-y-1 px-4 py-3.5 transition-colors hover:bg-muted focus-visible:-outline-offset-2 min-[900px]:grid-cols-[1.375rem_minmax(0,1fr)_9.5rem_7.5rem_10.5rem_1.25rem] [&::-webkit-details-marker]:hidden">
          <Icon aria-hidden="true" className={cn("size-[1.375rem]", look)} />
          <span className="type-row font-medium">{q.text}</span>
          <ChevronDownIcon aria-hidden="true" className="size-5 text-muted-foreground transition-transform duration-(--calm) group-open:rotate-180 min-[900px]:order-last" />
          <span className="type-label col-start-2 font-medium min-[900px]:col-start-auto">{STATE_NAMES[state]}</span>
          <span className="type-label col-start-2 text-muted-foreground min-[900px]:col-start-auto">{cold ? <Right got={cold.got} of={cold.of} /> : null}</span>
          <span className={cn("type-label col-start-2 inline-flex items-center gap-1.5 min-[900px]:col-start-auto", now ? "font-semibold text-primary-ink" : "text-muted-foreground")}>
            {due ? <><RotateCcwIcon aria-hidden="true" className="size-4 shrink-0" />Back {sayDay(due.day)}</> : null}
          </span>
        </summary>
        <div className="flex flex-col gap-5 px-4 pt-2 pb-6 min-[700px]:pl-[3.375rem]">
          {answers.length ? <BeforeAfter answers={answers} /> : null}
          {state === "new" || state === "started" ? <div><Button asChild variant="outline" size="sm"><Link to={`/lesson/${lesson.id}`}>Open “{lesson.title}”</Link></Button></div>
            : now ? <div><Button asChild variant="outline" size="sm"><Link to="/check">Answer it now</Link></Button></div> : null}
        </div>
      </details>
    </li>
  );
}

/** The questions that come back, the soonest first. */
function Coming({ p }: { p: Saved }) {
  const now = dueIds(p), list = [...now, ...waitingIds(p)].slice(0, 5);
  return (
    <section aria-labelledby="coming">
      <h2 id="coming" className="type-row">Questions that come back</h2>
      {list.length ? (
        <>
          <ul className="mt-3 divide-y border-y">
            {list.map((q) => <li key={q} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-6 py-3"><span className="font-medium">{QUESTIONS.find((x) => x.id === q)!.text}</span><span className={cn("type-label inline-flex items-center gap-1.5 self-start pt-0.5", now.includes(q) ? "font-semibold text-primary-ink" : "text-muted-foreground")}><RotateCcwIcon aria-hidden="true" className="size-4" />{sayDay(p.due[q]!.day)}</span></li>)}
          </ul>
          {now.length ? <Button asChild className="mt-5"><Link to="/check">Answer {count(now.length, "question")}, {count(CHECK_MINUTES * now.length, "minute")}</Link></Button> : null}
        </>
      ) : <><p className="mt-1 max-w-[44ch] text-muted-foreground">Two days after a lesson, its question comes back and stands here.</p>{lessonsLeft(p)[0] ? <Button asChild variant="outline" className="mt-4"><Link to={`/lesson/${lessonsLeft(p)[0]!.id}`}>Open “{lessonsLeft(p)[0]!.title}”</Link></Button> : null}</>}
    </section>
  );
}

/** The projects with a link of the reader. */
function Projects({ links }: { links: Saved["links"] }) {
  const list = PROJECT_LINES.filter((x) => links[x.id]);
  if (!list.length) return null;
  return (
    <section aria-labelledby="projects">
      <h2 id="projects" className="mb-4 type-section">Your projects</h2>
      <ul className="divide-y overflow-hidden rounded-[0.625rem] border">
        {list.map(({ id, title }) => (
          <li key={id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 px-4 py-3">
            <div>
              <Link to={`/build/${id}`} className="type-row underline-offset-4 hover:underline">{title}</Link>
              <p className="type-label text-muted-foreground wrap-anywhere">{links[id]!.slice("https://".length)}</p>
            </div>
            <Button asChild variant="outline" size="sm"><a href={links[id]} target="_blank" rel="noopener noreferrer" aria-label={`Open ${title} (new tab)`}>Open</a></Button>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function Progress() {
  const p = useProgress();
  const [open] = useState(() => freshest(get()));
  const points = rememberedLine(p);
  const later = PLANNED_QUESTIONS;
  return (
    <Page wide title="Progress" className="[&>div:last-child]:gap-10">
      <SaveWarning />
      <Course p={p} />
      <div className="grid items-start gap-6 min-[900px]:grid-cols-[27rem_minmax(0,1fr)]">
        <StudyCalendar p={p} />
        <div className="flex flex-col gap-8 rounded-xl border px-5 py-6 min-[900px]:p-6">
          <Coming p={p} />
          {points.length ? <section aria-labelledby="line" className="flex flex-1 flex-col"><h2 id="line" className="type-row mb-4">Remembered questions, day by day</h2><div className="flex-1"><RememberedLine points={points} top={READY_IDS.length} /></div></section> : null}
        </div>
      </div>
      <Projects links={p.links} />
      <section aria-labelledby="answers">
        <h2 id="answers" className="type-section">Your questions</h2>
        <p className="mb-4 text-muted-foreground">Open one to see your first answer next to your newest one.</p>
        <ul className="divide-y overflow-hidden rounded-[0.625rem] border">{QUESTIONS.map((q) => <Row key={q.id} q={q} p={p} open={q.id === open} />)}</ul>
        {later ? <p className="type-label mt-3 text-muted-foreground">{count(later, "more question belongs", "more questions belong")} to chapters that are planned.</p> : null}
      </section>
      <SavedData />
    </Page>
  );
}
