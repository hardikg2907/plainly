import { PlayIcon } from "lucide-react";
import { Fact, Hero, HeroTime, Place } from "@/components/hero";
import { Link } from "@/components/link";
import { Button } from "@/components/ui/button";
import { LESSON_LIST as LESSONS, type LessonLine, questionOf } from "@/content/outline";
import { sayDay } from "@/lib/dates";
import { placeIn } from "@/lesson/place";
import type { Progress } from "@/lib/store";
import { CHECK_MINUTES, count, isHalf, isNew, nextStep } from "@/progress/logic";

const Go = ({ to, children }: { to: string; children: string }) => (
  <Button asChild variant="hero" size="lg"><Link to={to}><PlayIcon aria-hidden="true" strokeWidth={2.4} />{children}</Link></Button>
);

const minutes = LESSONS.reduce((sum, l) => sum + l.minutes, 0);
/** Rounded to five, because nobody reads at exactly this speed. */
const ABOUT = 5 * Math.round(minutes / 5);

const Welcome = (
  <Hero lesson={LESSONS[0]!.id} title="Learn how AI apps work, from zero" text="Short lessons with pictures and plain words, for developers who have never worked with AI and want to be ready for the interview.">
    <Go to={`/lesson/${LESSONS[0]!.id}`}>Start the first lesson</Go>
    <HeroTime>{count(LESSONS.length, "lesson")}, about {ABOUT} minutes</HeroTime>
    <Fact>Free, no account</Fact>
  </Hero>
);

/** The one thing to do now. `lesson` is the next one of the chapter on screen, when it has one left. */
export function NextPanel({ p, lesson }: { p: Progress; lesson?: LessonLine }) {
  if (isNew(p)) return Welcome;
  if (lesson) {
    const half = isHalf(p, lesson), { state, part, parts, share, minutesLeft } = placeIn(lesson, p);
    return (
      <Hero lesson={lesson.id} title={lesson.title} text={lesson.line}>
        <Go to={`/lesson/${lesson.id}`}>{half ? "Continue" : "Start"}</Go>
        {half ? <><Place part={part} parts={parts} share={share} /><HeroTime>{minutesLeft} min left</HeroTime>{state === "idea" ? <Fact>Idea done</Fact> : null}</> : <HeroTime>{lesson.minutes} min</HeroTime>}
      </Hero>
    );
  }
  const next = nextStep(p);
  switch (next.kind) {
    case "check": {
      const n = next.ids.length;
      return (
        <Hero lesson={LESSONS.find((l) => l.question === next.ids[0])!.id} title={n === 1 ? "A question is back" : `${n} questions are back`} text={questionOf(next.ids[0]!).text}>
          <Go to="/check">Answer</Go><HeroTime>{n * CHECK_MINUTES} min</HeroTime>
        </Hero>
      );
    }
    case "drill": return <Hero lesson={next.drill.lesson} title={next.drill.title} text={next.drill.line}><Go to={`/drills/${next.drill.id}`}>Start the drill</Go><HeroTime>{next.drill.minutes} min</HeroTime></Hero>;
    case "project": return <Hero lesson="rag" title={next.project.title} text={next.project.line}><Go to={`/build/${next.project.id}`}>Open the project</Go><HeroTime>{next.project.time}</HeroTime></Hero>;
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
