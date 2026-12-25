import { CircleDashedIcon, TargetIcon } from "lucide-react";
import { Figure } from "@/components/figures";
import { Link } from "@/components/link";
import { List, Minutes, Row, type RowState } from "@/components/list";
import { Page } from "@/components/page";
import { Stats } from "@/components/stats";
import { Button } from "@/components/ui/button";
import { CHAPTER_LIST as CHAPTERS, type LessonLine, questionOf } from "@/content/outline";
import { NextPanel } from "@/course/next";
import { Back, StudyWeek } from "@/course/side";
import { placeIn } from "@/lesson/place";
import { type Progress, useProgress } from "@/lib/store";
import { count, currentChapter, drillsIn, drillsReady, dueIds, isDone, isHalf, lessonsIn, lessonsLeft, nextStep, projectsIn } from "@/progress/logic";
import { SaveWarning } from "@/progress/parts";

type Chapter = (typeof CHAPTERS)[number];

function LessonRow({ p, lesson, here, due }: { p: Progress; lesson: LessonLine; here: boolean; due: boolean }) {
  const done = isDone(p, lesson), half = isHalf(p, lesson), { share } = placeIn(lesson, p);
  const state: RowState = due ? "back" : done ? "finished" : here ? "next" : half ? "started" : "open";
  return (
    <Row to={due ? "/check" : `/lesson/${lesson.id}`} art={<Figure lesson={lesson.id} />} title={lesson.title} line={questionOf(lesson.question).short} state={state} value={share} here={here} later={!done && !here && !half}
      strong={due || here} note={due ? "Back today" : here ? "You are here" : <Minutes>{lesson.minutes} min</Minutes>} />
  );
}

/** Practice belongs to a chapter, so it is the last row of the lessons. */
function PracticeRow({ p, chapter, here }: { p: Progress; chapter: string; here: boolean }) {
  const drills = drillsIn(chapter), projects = projectsIn(chapter), ready = drillsReady(p, drills).length;
  if (!drills.length && !projects.length) return null;
  return (
    <Row to="/practice" art={<TargetIcon className="size-6 text-muted-foreground" strokeWidth={1.7} />} title="Drills and projects" line={`${count(drills.length, "short drill")}, then ${count(projects.length, "project")} to build yourself`}
      state="next" here={here} strong={here} note={here ? "You are here" : ready ? `${ready} ready` : null} />
  );
}

function Written({ p, chapter }: { p: Progress; chapter: Chapter }) {
  const lesson = lessonsLeft(p).find((l) => l.chapter === chapter.id);
  const due = dueIds(p), step = nextStep(p).kind;
  return (
    <>
      <NextPanel p={p} lesson={lesson} />
      <div className="grid items-start gap-x-7 gap-y-6 min-[1044px]:grid-cols-[minmax(0,1fr)_19.75rem]">
        <section aria-label="Lessons">
          <List>
            {lessonsIn(chapter.id).map((l) => <LessonRow key={l.id} p={p} lesson={l} here={l === lesson} due={due.includes(l.question)} />)}
            <PracticeRow p={p} chapter={chapter.id} here={step === "drill" || step === "project"} />
          </List>
        </section>
        <div className="grid gap-4 min-[700px]:max-[1043px]:grid-cols-2">
          {/* The panel above already shows the question in this case. */}
          {step === "check" ? null : <Back p={p} />}
          <StudyWeek p={p} />
        </div>
      </div>
    </>
  );
}

function Planned({ p, chapter }: { p: Progress; chapter: Chapter }) {
  const now = currentChapter(p);
  return (
    <>
      <section aria-labelledby="planned" className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4 rounded-xl border bg-panel px-5 py-6 min-[700px]:px-8">
        <div>
          <h2 id="planned" className="type-section flex items-center gap-2.5"><CircleDashedIcon aria-hidden="true" className="size-[1.375rem] shrink-0 text-muted-foreground" />This chapter is planned</h2>
          <p className="mt-1.5 text-[1.0625rem] text-muted-foreground">{chapter.text} The lessons are not written yet.</p>
        </div>
        <Button asChild variant="outline" className="max-w-full shrink"><Link to="/">Go to “{now.title}”</Link></Button>
      </section>
      {chapter.planned.length ? (
        <section aria-labelledby="will">
          <h2 id="will" className="type-section mb-3">Lessons and their questions</h2>
          <List>{chapter.planned.map((l) => <Row key={l.title} art={<CircleDashedIcon className="size-6 text-muted-foreground" strokeWidth={1.6} />} title={l.title} line={questionOf(l.question).text} state="open" note="Planned" />)}</List>
        </section>
      ) : null}
    </>
  );
}

/** The course, one chapter at a time. Without an id it opens where the reader is. */
export default function Course({ id }: { id: string }) {
  const p = useProgress();
  const chapter = id ? CHAPTERS.find((c) => c.id === id) : currentChapter(p);
  if (!chapter) return <Page title="Chapter not found" intro="There is no chapter at this address."><div><Button asChild><Link to="/">Go to the course</Link></Button></div></Page>;
  return (
    <Page wide title={chapter.title} stats={<Stats p={p} />} className="[&>div:last-child]:mt-5 [&>div:last-child]:gap-[1.375rem]">
      <SaveWarning />
      {chapter.ready ? <Written p={p} chapter={chapter} /> : <Planned p={p} chapter={chapter} />}
    </Page>
  );
}
