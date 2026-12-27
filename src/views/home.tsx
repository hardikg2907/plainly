import { TargetIcon } from "lucide-react";
import { use } from "react";
import { Figure } from "@/components/figures";
import { Link } from "@/components/link";
import { List, Minutes, Row, type RowState } from "@/components/list";
import { Page } from "@/components/page";
import { Stats } from "@/components/stats";
import { Button } from "@/components/ui/button";
import { type LessonLine, lineOf } from "@/content/lines";
import { CHAPTER_LIST as CHAPTERS } from "@/content/outline";
import { NextPanel } from "@/course/next";
import { Back, StudyWeek } from "@/course/side";
import { drillsOf } from "@/drills/logic";
import { placeIn } from "@/lesson/place";
import { keep } from "@/lib/load";
import { type Progress, useProgress } from "@/lib/store";
import { count, currentChapter, drillsIn, drillsReady, dueIds, isDone, isHalf, lessonsIn, lessonsLeft, nextStep, projectsIn } from "@/progress/logic";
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

function LessonRow({ p, lesson, here, due, fresh }: { p: Progress; lesson: LessonLine; here: boolean; due: boolean; fresh: boolean }) {
  const done = isDone(p, lesson), half = isHalf(p, lesson), { share, state: at } = placeIn(lesson, p), idea = at === "idea";
  const state: RowState = due ? "back" : done ? "finished" : idea ? "idea" : here ? "next" : half ? "started" : "open";
  return (
    <Row to={due ? "/check" : `/lesson/${lesson.id}`} art={<Figure lesson={lesson.id} />} title={lesson.title} line={lesson.line} state={state} value={share} fresh={fresh} here={here} later={!done && !here && !half}
      strong={due || here || idea} note={due ? "Back today" : idea ? <><span>Idea done</span>{here ? <span>You are here</span> : null}</> : here ? "You are here" : <Minutes>{lesson.minutes} min</Minutes>} />
  );
}

/** Practice belongs to a chapter, so it is the last row of the lessons. */
function PracticeRow({ p, chapter, here }: { p: Progress; chapter: string; here: boolean }) {
  const drills = drillsOf("practice", drillsIn(chapter)), projects = projectsIn(chapter), ready = drillsReady(p, drills).length;
  if (!drills.length && !projects.length) return null;
  return (
    <Row to="/practice" art={<TargetIcon className="size-6 text-muted-foreground" strokeWidth={1.7} />} title="Drills and projects" line={`${count(drills.length, "short drill")}, then ${count(projects.length, "project")} to build yourself`}
      state="next" here={here} strong={here} note={here ? "You are here" : ready ? `${ready} ready` : null} />
  );
}

function Written({ p, chapter }: { p: Progress; chapter: Chapter }) {
  const next = lessonsLeft(p).find((l) => l.chapter === chapter.id), lesson = next && lineOf(next.id);
  const due = dueIds(p), step = nextStep(p).kind, fresh = freshLesson(p, useSeen());
  // A new reader starts with the first chapter, whichever chapter is open.
  const here = step === "welcome" ? lessonsLeft(p)[0]!.id : lesson?.id;
  return (
    <>
      <NextPanel p={p} lesson={lesson} />
      <div className="grid items-start gap-x-7 gap-y-6 min-[1044px]:grid-cols-[minmax(0,1fr)_19.75rem]">
        <section aria-label="Lessons">
          <List>
            {lessonsIn(chapter.id).map((l) => <LessonRow key={l.id} p={p} lesson={lineOf(l.id)} here={l.id === here} due={due.includes(l.question)} fresh={l === fresh} />)}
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

/** The course, one chapter at a time. Without an id it opens where the reader is. */
export default function Course({ id }: { id: string }) {
  const p = useProgress();
  const chapter = id ? CHAPTERS.find((c) => c.id === id) : currentChapter(p);
  if (!chapter) return <Page title="Chapter not found" intro="There is no chapter at this address."><div><Button asChild><Link to="/">Go to the course</Link></Button></div></Page>;
  return (
    <Page wide title={chapter.title} intro={chapter.line} stats={<Stats p={p} />} className="[&>div:last-child]:mt-5 [&>div:last-child]:gap-[1.375rem]">
      <SaveWarning />
      {chapter.ready ? <Written p={p} chapter={chapter} /> : <Planned chapter={chapter.id} />}
    </Page>
  );
}
