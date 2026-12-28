import { CheckIcon } from "lucide-react";
import { type ReactNode, use } from "react";
import { LargeFrame } from "@/components/figure-frames";
import { LargeFigure, playFigure } from "@/components/figures";
import { Link } from "@/components/link";
import { play } from "@/components/move";
import { Page } from "@/components/page";
import { Stats } from "@/components/stats";
import { Button } from "@/components/ui/button";
import { type LessonLine, lineOf } from "@/content/lines";
import { CHAPTER_LIST as CHAPTERS } from "@/content/outline";
import { art as bench, moves } from "@/course/bench";
import { NextPanel } from "@/course/next";
import { Back, StudyWeek } from "@/course/side";
import { drillsOf } from "@/drills/logic";
import { placeIn } from "@/lesson/place";
import { keep } from "@/lib/load";
import { type Progress, useProgress } from "@/lib/store";
import { cn } from "@/lib/utils";
import { count, currentChapter, drillsIn, drillsReady, dueIds, isDone, isHalf, isNew, lessonsIn, lessonsLeft, nextStep, projectsIn } from "@/progress/logic";
import { SaveWarning } from "@/progress/parts";
import { freshLesson, useSeen } from "@/progress/seen";

/** Few readers open a planned chapter, so its questions are not part of the first page. */
const planned = keep(() => import("@/course/planned"));
type Chapter = (typeof CHAPTERS)[number];
export const prepare = async (id: string) => { if (CHAPTERS.some((c) => c.id === id && !c.ready)) await planned(""); };
function Planned({ chapter }: { chapter: string }) {
  const View = use(planned("")).default;
  return <View chapter={chapter} />;
}

interface PlateProps { to: string; art: ReactNode; play: (root: Element) => void; title: string; line: string; note: ReactNode; strong?: boolean; done?: boolean; fresh?: boolean; here?: boolean; className?: string }
/** One lesson as a drawing with its name. The whole plate is the link, and the drawing plays its idea under the pointer. */
function Plate({ to, art, play, title, line, note, strong, done, fresh, here, className }: PlateProps) {
  return (
    <li className={cn("plate-box", className)}>
      <Link to={to} aria-current={here ? "step" : undefined} data-done={done || undefined} onPointerEnter={(e) => e.pointerType === "mouse" && play(e.currentTarget)} onFocus={(e) => e.currentTarget.matches(":focus-visible") && play(e.currentTarget)} className="plate block h-full rounded-xl">
        <span aria-hidden="true" className="plate-art">{art}{done ? <span className="plate-check"><CheckIcon strokeWidth={3} className={cn(fresh && "new-check")} /></span> : null}</span>
        <span className="plate-top mt-3.5 flex items-start justify-between gap-4 text-[1.1875rem] leading-[1.3]">
          <span className="plate-name font-semibold tracking-[-0.01em]">{title}</span>
          <span className={cn("shrink-0 text-[0.9375rem] leading-[1.6]", strong ? "font-semibold text-primary-ink" : done ? "font-semibold text-good" : "text-muted-foreground")}>{note}</span>
        </span>
        <span className="mt-1 block text-pretty text-muted-foreground">{line}</span>
      </Link>
    </li>
  );
}

function LessonPlate({ p, lesson, here, due, fresh }: { p: Progress; lesson: LessonLine; here: boolean; due: boolean; fresh: boolean }) {
  const done = isDone(p, lesson), half = isHalf(p, lesson), idea = placeIn(lesson, p).state === "idea";
  const note = due ? "Back today" : done ? "Finished" : idea ? here ? "Idea done, you are here" : "Idea done" : here ? "You are here" : half ? "Started" : `${lesson.minutes} min`;
  return <Plate to={due ? "/check" : `/lesson/${lesson.id}`} art={<LargeFigure lesson={lesson.id} className="h-auto w-full" />} play={(root) => playFigure(lesson.id, root)} title={lesson.title} line={lesson.line} note={note} strong={due || here || idea} done={done} fresh={fresh} here={here} />;
}

/** Practice belongs to a chapter, so it is the last plate of the lessons. */
function PracticePlate({ p, chapter, here, wide }: { p: Progress; chapter: string; here: boolean; /** It takes the last two places of its row. */ wide: boolean }) {
  const drills = drillsOf("practice", drillsIn(chapter)), projects = projectsIn(chapter), ready = drillsReady(p, drills).length;
  if (!drills.length && !projects.length) return null;
  return (
    <Plate to="/practice" className={cn(wide && "min-[1180px]:col-span-2")} play={(root) => play(root, moves)} art={<><LargeFrame viewBox="4 0 338 188.5" className={cn("h-auto w-full", wide && "min-[1180px]:hidden")}>{bench}</LargeFrame>{wide ? <LargeFrame viewBox="0 0 718 184" className="h-auto w-full max-[1179px]:hidden">{bench}</LargeFrame> : null}</>} title="Drills and projects" line={`${count(drills.length, "short drill")}, then ${count(projects.length, "project")} to build yourself`}
      here={here} strong={here} note={here ? "You are here" : ready ? `${ready} ready` : null} />
  );
}

function Lessons({ p, chapter }: { p: Progress; chapter: Chapter }) {
  const next = lessonsLeft(p).find((l) => l.chapter === chapter.id);
  const due = dueIds(p), step = nextStep(p).kind, fresh = freshLesson(p, useSeen());
  // A new reader starts with the first chapter, whichever chapter is open.
  const here = step === "welcome" ? lessonsLeft(p)[0]!.id : next?.id, lessons = lessonsIn(chapter.id);
  return (
    <section aria-label="Lessons">
      <ul className="on-paper grid gap-x-8 gap-y-6 min-[640px]:gap-y-11 min-[640px]:grid-cols-2 min-[1180px]:grid-cols-3">
        {lessons.map((l) => <LessonPlate key={l.id} p={p} lesson={lineOf(l.id)} here={l.id === here} due={due.includes(l.question)} fresh={l === fresh} />)}
        <PracticePlate p={p} chapter={chapter.id} here={step === "drill" || step === "project"} wide={lessons.length % 3 === 1} />
      </ul>
    </section>
  );
}

function Written({ p, chapter }: { p: Progress; chapter: Chapter }) {
  // A new reader starts with the first lesson of the course, whichever chapter is open.
  const fresh = isNew(p), next = lessonsLeft(p).find((l) => fresh || l.chapter === chapter.id);
  return (
    <Page wide title={chapter.title} intro={chapter.line} stats={fresh ? null : <Stats p={p} />} next={<NextPanel p={p} lesson={next && lineOf(next.id)} />}>
      <SaveWarning />
      {/* A new reader has no questions and no days yet. */}
      {fresh ? null : (
        <div className="mb-1 grid gap-x-16 gap-y-8 min-[900px]:grid-cols-[minmax(0,1fr)_19rem]">
          {/* The panel above already shows the question in this case. */}
          {nextStep(p).kind === "check" && !next ? <span /> : <Back p={p} />}
          <StudyWeek p={p} />
        </div>
      )}
      <Lessons p={p} chapter={chapter} />
    </Page>
  );
}

/** The course, one chapter at a time. Without an id it opens where the reader is. */
export default function Course({ id }: { id: string }) {
  const p = useProgress();
  const chapter = id ? CHAPTERS.find((c) => c.id === id) : currentChapter(p);
  if (!chapter) return <Page title="Chapter not found" intro="There is no chapter at this address."><div><Button asChild><Link to="/course">Go to the course</Link></Button></div></Page>;
  if (chapter.ready) return <Written p={p} chapter={chapter} />;
  return <Page wide title={chapter.title} intro={chapter.line} stats={<Stats p={p} />}><SaveWarning /><Planned chapter={chapter.id} /></Page>;
}
