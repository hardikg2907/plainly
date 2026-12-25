import { PlayIcon } from "lucide-react";
import { useEffect } from "react";
import { Figure } from "@/components/figures";
import { Hero, HeroTime } from "@/components/hero";
import { Link } from "@/components/link";
import { List, Minutes, Row } from "@/components/list";
import { Page } from "@/components/page";
import { Button } from "@/components/ui/button";
import { CHAPTER_LIST as CHAPTERS, type DrillLine, DRILL_LIST as DRILLS, LESSON_LIST as LESSONS, type ProjectLine } from "@/content/outline";
import { preloadKind } from "@/drills/kinds";
import { Rounds } from "@/follow/practice";
import { nextLesson, suggest } from "@/drills/logic";
import { sayDay } from "@/lib/dates";
import { path } from "@/lib/router";
import { type Progress, useProgress } from "@/lib/store";
import { chapterCount, count, drillsIn, projectsIn, ticksOf } from "@/progress/logic";
import { arrive } from "@/search/arrive";

const titleOf = (lesson: string) => LESSONS.find((l) => l.id === lesson)!.title;

function Suggested({ p }: { p: Progress }) {
  const drill = suggest(p), again = drill ? p.drills[drill.id] : undefined;
  if (drill) return (
    <Hero lesson={drill.lesson} title={drill.title} text={again ? `You did this one ${sayDay(again)}. Try it once more.` : DRILLS.find((d) => d.id === drill.id)!.line}>
      <Button asChild variant="hero" size="lg"><Link to={`/drills/${drill.id}`} onMouseEnter={() => preloadKind(drill.kind)}><PlayIcon aria-hidden="true" strokeWidth={2.4} />{again ? "Do it again" : "Start the drill"}</Link></Button>
      <HeroTime>{drill.minutes} min</HeroTime>
    </Hero>
  );
  const lesson = nextLesson(p)!;
  return (
    <Hero lesson={lesson.id} title="Start with a lesson" text={`Each drill uses an idea from a lesson. After “${lesson.title}”, more of them are ready.`}>
      <Button asChild variant="hero" size="lg"><Link to={`/lesson/${lesson.id}`}><PlayIcon aria-hidden="true" strokeWidth={2.4} />Start the lesson</Link></Button>
      <HeroTime>{lesson.minutes} min</HeroTime>
    </Hero>
  );
}

function DrillRow({ p, drill, here }: { p: Progress; drill: DrillLine; here: boolean }) {
  const done = p.drills[drill.id], ready = Boolean(p.lessons[drill.lesson]?.done);
  return (
    <Row to={`/drills/${drill.id}`} onPoint={() => preloadKind(drill.kind)} art={<Figure lesson={drill.lesson} />} title={drill.title} line={`${drill.name}${drill.kind === "code" ? " (optional)" : ""}. ${drill.line}`} here={here} later={!done && !ready}
      state={done ? "finished" : ready ? "next" : "open"} strong={!done && ready}
      note={done ? `Done ${sayDay(done)}` : <><span>{ready ? "Ready" : `After: ${titleOf(drill.lesson)}`}</span><Minutes className="whitespace-nowrap min-[700px]:w-[4.75rem]">{drill.minutes} min</Minutes></>} />
  );
}

function ProjectRow({ p, project }: { p: Progress; project: ProjectLine }) {
  const ticks = ticksOf(p, project), of = project.must.length, lessons = chapterCount(p, project.chapter), ready = lessons.done === lessons.of;
  return (
    <Row to={`/build/${project.id}`} art={<Figure lesson={ART[project.id] ?? "rag"} />} title={project.title} line={project.line} later={!ready && !ticks}
      state={ticks === of ? "finished" : ticks ? "started" : ready ? "next" : "open"} value={ticks / of} strong={ready && !ticks}
      note={<><span>{ticks ? `${ticks} of ${of} done` : ready ? "Ready" : `After all ${count(lessons.of, "lesson")}`}</span><Minutes className="min-[700px]:w-[9.375rem]">{project.time}</Minutes></>} />
  );
}
/** The drawing of the idea that each project is about. */
const ART: Record<string, string> = { "help-centre": "rag", "prove-it": "measure", "your-docs": "chunk" };

export default function Practice() {
  const p = useProgress();
  const now = suggest(p);
  // The old address of the take-homes opens at their part of the page, one frame after the app scrolled to the top.
  useEffect(() => {
    if (!path().startsWith("/build")) return;
    const frame = requestAnimationFrame(arrive);
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <Page wide title="Practice" stats={<p className="type-label text-muted-foreground"><b className="text-[1.1875rem] leading-6 font-bold text-foreground">{DRILLS.filter((d) => p.drills[d.id]).length}</b> of {count(DRILLS.length, "drill")} done</p>} className="[&>div:last-child]:mt-5">
      <Suggested p={p} />
      {CHAPTERS.filter((c) => drillsIn(c.id).length || projectsIn(c.id).length).map((c) => (
        <section key={c.id} aria-labelledby={`c-${c.id}`} className="flex flex-col gap-3">
          <h2 id={`c-${c.id}`} className="type-section">{c.title}</h2>
          <h3 className="sr-only">Drills</h3>
          <List>{drillsIn(c.id).map((d) => <DrillRow key={d.id} p={p} drill={d} here={d.id === now?.id && !p.drills[d.id]} />)}</List>
          <Rounds p={p} chapter={c.id} />
          <div className="mt-4">
            <h3 tabIndex={-1} data-arrive className="type-section">Projects to build</h3>
            <p className="text-muted-foreground">Companies often send a small project before an interview. These build on all the lessons of the chapter.</p>
          </div>
          <List>{projectsIn(c.id).map((x) => <ProjectRow key={x.id} p={p} project={x} />)}</List>
        </section>
      ))}
    </Page>
  );
}
