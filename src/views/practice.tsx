import { PlayIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { Figure } from "@/components/figures";
import { Hero, HeroTime } from "@/components/hero";
import { Link } from "@/components/link";
import { List, Minutes, Row } from "@/components/list";
import { Page } from "@/components/page";
import { Button } from "@/components/ui/button";
import { CHAPTER_LIST as CHAPTERS, type DrillLine, DRILL_LIST as DRILLS, LESSON_LIST as LESSONS, type ProjectLine } from "@/content/outline";
import { countOf, type Filter, FILTERS, keepFilter, lastFilter, showDrills, showProjects, showRounds } from "@/drills/filter";
import { preloadKind } from "@/drills/kinds";
import { nextLesson, suggest } from "@/drills/logic";
import { Rounds } from "@/follow/practice";
import { sayDay } from "@/lib/dates";
import { cameBack, path } from "@/lib/router";
import { type Progress, useProgress } from "@/lib/store";
import { cn } from "@/lib/utils";
import { chapterCount, count, drillsIn, lessonsIn, projectsIn, ticksOf } from "@/progress/logic";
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

const button = "type-label inline-flex min-h-9 items-center gap-2 rounded-lg border px-3 font-medium transition-colors";

function Filters({ p, now, onPick }: { p: Progress; now: Filter; onPick: (f: Filter) => void }) {
  return (
    <div role="group" aria-label="Show" className="flex flex-wrap gap-2">
      {FILTERS.map(({ id, name }) => {
        const n = countOf(p, id), on = id === now;
        return (
          <button key={id} type="button" aria-pressed={on} onClick={() => onPick(id)} className={cn(button, on ? "border-ring bg-primary-soft text-primary-ink inset-ring inset-ring-ring" : "text-muted-foreground hover:border-control-border hover:text-foreground")}>
            {name}<span className={on ? undefined : "font-normal"}>{n}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Says what makes a drill ready, because an empty list alone looks like a fault. */
function NothingReady({ p, onAll }: { p: Progress; onAll: () => void }) {
  const lesson = nextLesson(p);
  return (
    <div className="flex flex-col items-start gap-4 rounded-[0.625rem] border border-dashed border-control-border px-5 py-7">
      <div>
        <p className="type-row">{lesson ? "Nothing is ready yet" : "You have done everything here"}</p>
        <p className="mt-1 max-w-[60ch] text-muted-foreground">{lesson ? `Each drill gets ready when you finish its lesson. The next one is “${lesson.title}”. You can also open any drill now.` : "You can do each drill again at any time."}</p>
      </div>
      <div className="flex flex-wrap gap-3">
        {lesson ? <Button asChild variant="outline"><Link to={`/lesson/${lesson.id}`}>Open the lesson</Link></Button> : null}
        <Button variant="ghost" onClick={onAll}>Show all</Button>
      </div>
    </div>
  );
}

export default function Practice() {
  const p = useProgress();
  const now = suggest(p);
  const [filter, setFilter] = useState(lastFilter);
  const [picked, setPicked] = useState(false);
  const pick = (f: Filter) => { keepFilter(f); setFilter(f); setPicked(true); };
  // The old address of the take-homes opens at their part of the page, one frame after the app scrolled to the top.
  useEffect(() => {
    if (!path().startsWith("/build") || cameBack()) return;
    const frame = requestAnimationFrame(arrive);
    return () => cancelAnimationFrame(frame);
  }, []);
  const chapters = CHAPTERS.map((c) => ({ ...c, drills: showDrills(p, drillsIn(c.id), filter), rounds: showRounds(p, lessonsIn(c.id), filter), projects: showProjects(p, projectsIn(c.id), filter) })).filter((c) => c.drills.length || c.rounds.length || c.projects.length);
  return (
    <Page wide title="Practice" stats={<p className="type-label text-muted-foreground"><b className="text-[1.1875rem] leading-6 font-bold text-foreground">{DRILLS.filter((d) => p.drills[d.id]).length}</b> of {count(DRILLS.length, "drill")} done</p>} className="[&>div:last-child]:mt-5 [&>div:last-child]:gap-6">
      <Suggested p={p} />
      <Filters p={p} now={filter} onPick={pick} />
      {/* A new list arrives as a whole, also when its first row is the same. The first one comes with the page. */}
      <div key={filter} className={cn("flex flex-col gap-6", picked && "animate-quick")}>
        {chapters.length ? chapters.map((c) => (
          <section key={c.id} aria-labelledby={`c-${c.id}`} className="flex flex-col gap-3">
            <h2 id={`c-${c.id}`} className="type-section">{c.title}</h2>
            {c.drills.length ? <><h3 className="sr-only">Drills</h3><List>{c.drills.map((d) => <DrillRow key={d.id} p={p} drill={d} here={d.id === now?.id && !p.drills[d.id]} />)}</List></> : null}
            <Rounds p={p} chapter={c.id} filter={filter} className={c.drills.length ? "mt-4" : undefined} />
            {c.projects.length ? (
              <>
                <div className={c.drills.length || c.rounds.length ? "mt-4" : undefined}>
                  <h3 tabIndex={-1} data-arrive className="type-section">Projects to build</h3>
                  <p className="text-muted-foreground">Companies often send a small project before an interview. These build on all the lessons of the chapter.</p>
                </div>
                <List>{c.projects.map((x) => <ProjectRow key={x.id} p={p} project={x} />)}</List>
              </>
            ) : null}
          </section>
        )) : <NothingReady p={p} onAll={() => pick("all")} />}
      </div>
      <p role="status" className="sr-only">{filter === "all" ? "" : `${countOf(p, filter)} shown`}</p>
    </Page>
  );
}
