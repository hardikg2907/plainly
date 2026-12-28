import { PlayIcon } from "lucide-react";
import { Fact, Hero, HeroTime, Place } from "@/components/hero";
import { Link } from "@/components/link";
import { Button } from "@/components/ui/button";
import { drillLine, type LessonLine, LESSON_LINES as LESSONS, lineOf, PROJECT_LINES, questionOf } from "@/content/lines";
import { CHAPTER_LIST } from "@/content/outline";
import { sayDay } from "@/lib/dates";
import { placeIn } from "@/lesson/place";
import type { Progress } from "@/lib/store";
import { CHECK_MINUTES, isHalf, isNew, lessonsIn, nextStep } from "@/progress/logic";

const Go = ({ to, children }: { to: string; children: string }) => (
  <Button asChild variant="hero" size="lg" className="max-w-full shrink"><Link to={to}><PlayIcon aria-hidden="true" strokeWidth={2.4} className="fill-current" />{children}</Link></Button>
);

/** The one thing to do now. `left` is the next lesson of the chapter on screen, when it has one left. After that comes the next one of the course. */
export function NextPanel({ p, lesson: left }: { p: Progress; lesson?: LessonLine }) {
  const next = nextStep(p), lesson = left ?? (next.kind === "lesson" ? lineOf(next.lesson.id) : undefined);
  if (lesson) {
    const half = isHalf(p, lesson), all = lessonsIn(lesson.chapter), { state, part, parts, share, minutesLeft } = placeIn(lesson, p);
    const place = `Lesson ${all.findIndex((l) => l.id === lesson.id) + 1} of ${all.length}`;
    return (
      <Hero lesson={lesson.id} over={left ? place : `${CHAPTER_LIST.find((c) => c.id === lesson.chapter)!.title}. ${place}`} title={lesson.title} text={questionOf(lesson.question).text}>
        <Go to={`/lesson/${lesson.id}`}>{half ? "Continue" : isNew(p) ? "Start the first lesson" : "Start"}</Go>
        {half ? <><Place part={part} parts={parts} share={share} /><HeroTime>{minutesLeft} min left</HeroTime>{state === "idea" ? <Fact>Idea done</Fact> : null}</> : <HeroTime>{lesson.minutes} min</HeroTime>}
      </Hero>
    );
  }
  switch (next.kind) {
    case "check": {
      const n = next.ids.length;
      return (
        <Hero lesson={LESSONS.find((l) => l.question === next.ids[0])!.id} title={n === 1 ? "A question is back" : `${n} questions are back`} text={questionOf(next.ids[0]!).text}>
          <Go to="/check">Answer</Go><HeroTime>{n * CHECK_MINUTES} min</HeroTime>
        </Hero>
      );
    }
    case "drill": {
      const drill = drillLine(next.drill.id);
      return <Hero lesson={drill.lesson} title={drill.title} text={drill.line}><Go to={`/drills/${drill.id}`}>Start the drill</Go><HeroTime>{drill.minutes} min</HeroTime></Hero>;
    }
    case "project": {
      const project = PROJECT_LINES.find((x) => x.id === next.project.id)!;
      return <Hero lesson={project.art} title={project.title} text={project.line}><Go to={`/build/${project.id}`}>Open the project</Go><HeroTime>{project.time}</HeroTime></Hero>;
    }
    default: {
      const day = next.kind === "wait" ? next.day : null;
      return (
        <Hero lesson={LESSONS.at(-1)!.id} title="You have finished everything here" text={day ? `The next question comes back ${sayDay(day)}. Until then, you can read your answers again.` : "You can read your answers again at any time."}>
          <Go to="/progress">See your answers</Go>
        </Hero>
      );
    }
  }
}
